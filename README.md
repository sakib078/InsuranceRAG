# InsuranceRAG

Ask a question about Ontario auto insurance, get an answer with the clause it came from.

Every answer cites a provision you can open on ontario.ca and read yourself, or it refuses.
The interesting part isn't the pipeline: the whole thing is measured against a hand-labelled
golden set, so the weak spots are numbers rather than opinions.

> **Status:** works end to end and is measured: hybrid search plus an agent with guardrails.
> Next: a public demo on AWS ([system design](docs/system_design.md)).

> [!TIP]
> **What it costs to run:** about **a tenth of a cent per question** and **$0.20 per eval run**
> on Vertex AI, or **~$5 a month** at 100 questions a day.
> → [Unit economics](docs/unit_economics.md)

**Contents:** [Why it's hard](#why-insurance-is-hard-for-ai-search) ·
[How it works](#how-it-works) · [Components](#main-components) · [Results](#results) ·
[Quickstart](#quickstart) · [Project layout](#project-layout) · [Docs](#docs) ·
[Corpus and licence](#corpus-and-licence)

---

## Why insurance is hard for AI search

In a policy, the clause that gives coverage and the clause that takes it away often use almost
the same words: *"loss or damage caused by collision"* and *"this policy does not cover loss or
damage caused by collision."* A standard AI search sees them as near-identical. If it picks the
wrong one, the answer sounds confident and is wrong in the way that costs the claimant money.

Two more problems we measured on this corpus:

- **Section numbers get lost.** A search for *"s. 31"* rated its top five results within 0.006 of
  each other, a tie, so it could not tell the right section from the rest.
  → *We added exact-word search next to meaning-based search.*
- **Same question, different words, different answers.** *"My insurance company stopped my wage
  loss payments"* and *"When can an insurer refuse to pay income replacement benefits?"* ask the
  same thing but returned no clauses in common, and neither found s. 31, the section that answers
  both. A claimant and a lawyer would get different law back.
  → *The agent splits each question into smaller ones and always runs a separate search for
  exclusions.*

## How it works

Two parts: an **offline build** that turns legislation into a search index once, and an
**agent** that answers each question.

1. **Guard input:** removes personal data before any model sees the question, and stops
   requests for legal strategy, quotes or recommendations, and prompt injection.
2. **Plan:** a small model splits the question into a few sub-questions (cached).
3. **Search:** each sub-question runs through hybrid search: meaning (embeddings) plus exact
   words (BM25), merged by rank.
4. **Exclusion check:** always runs. It looks for the clause that limits or cancels what was found.
5. **Assemble and answer:** the best ~13 chunks go to `gpt-oss-120b`, which must cite them.
   If it refuses, cites nothing, or no exclusion clause made it in, the agent retries **once**
   with a larger context budget. Still nothing cited → refusal.
6. **Guard output:** replaces any answer with advice or certainty wording, or with phone numbers
   or links not found in the excerpts, and adds the disclaimer to every answer.

The path is a fixed graph, not a free agent: *if the model can decide to skip the exclusion
check, it eventually will.*

**Architecture diagrams**

| Diagram | Shows |
|---|---|
| [Layered architecture and request lifecycle](docs/agent_architecture.md#the-architecture) | who talks to whom, and one question from top to bottom |
| [The agent graph](docs/agent_architecture.md#the-graph) | the fixed steps and the one retry |
| [Guardrails](docs/agent_architecture.md#guardrails) | the checks before and after the agent |
| [Web supplement](docs/agent_architecture.md#web-supplement) | how public pages are found and shown beneath a refusal |
| [Deployment on AWS](docs/system_design.md#5-high-level-design) | the planned public setup (Phase 8) |

## Main components

| Component | What it does | Code | Read more |
|---|---|---|---|
| **Corpus** | 20 public documents with URL, date, status and licence recorded for each | `data/manifest.csv`, `scripts/fetch_corpus.py` | [sourceMap.md](docs/sourceMap.md) |
| **Ingestion and chunking** | One chunk per legal provision, never merged across clauses; each chunk tagged with a role (coverage, exclusion, definition, condition…) and its locator, e.g. `O. Reg. 34/10 s. 31` | `insurance_rag/ingest/`, `scripts/ingest.py` | [plan.md](docs/plan.md) |
| **Search index** | Chunks and vectors in one ~20 MB file, loaded into memory; no database | `insurance_rag/retrieval/memory.py`, `scripts/index.py` | [system_design.md §6.1](docs/system_design.md) |
| **Hybrid search** | Dense top 50 + BM25 top 20, fused by weighted reciprocal rank fusion (RRF) | `insurance_rag/retrieval/search.py` | [plan.md, Phase 4](docs/plan.md) |
| **Agent** | The fixed steps above: plan, search, exclusion check, answer, one retry | `insurance_rag/agent/graph.py`, `tools.py`, `decompose.py` | [agent_architecture.md](docs/agent_architecture.md) |
| **Citations** | Every answer cites locators; a verifier matches them against the excerpts shown, and an answer that cites nothing becomes a refusal | `insurance_rag/generation/` | [agent_architecture.md](docs/agent_architecture.md#citation-verifier) |
| **Guardrails** | Seven business rules (no advice, no selling, no legal strategy, no personal data to a model), plain code with no model call | `insurance_rag/agent/policy.py`, `policy_rules.json` | [agent_architecture.md](docs/agent_architecture.md#guardrails) |
| **Web supplement** | Optional: public pages shown *beneath* a refusal, never inside an answer | `insurance_rag/agent/web.py` | [agent_architecture.md](docs/agent_architecture.md#web-supplement) |
| **Evaluation** | 62 hand-written questions labelled with the clauses that must be found; retrieval scored by set arithmetic, answers by LLM judges on LangSmith | `evals/` | [Results](#results) |
| **Models** | One table of OpenAI-compatible endpoints: Vertex AI (paid), Groq and Gemini (free tiers) | `insurance_rag/providers.py`, `config.py` | [unit_economics.md](docs/unit_economics.md) |

## Results

62 hand-written question/answer pairs over 20 Ontario documents (3,896 chunks). Each row changes
one thing from the row above.

| Configuration | recall single | recall multi | exclusion recall | citation accuracy | correctness | groundedness |
|---|---|---|---|---|---|---|
| Dense only | 0.667 | 0.095 | 0.462 | 0.499 | 0.710 | 0.661 |
| + BM25 keyword search, fused by RRF | 0.708 | 0.095 | 0.500 | 0.520 | 0.726 | 0.677 |
| + retry ladder | 0.708 | 0.111 | 0.478 | 0.633 | 0.807 | 0.774 |
| + retry ladder, rerun on Vertex AI (control) | 0.708 | 0.143 | 0.500 | 0.675 | 0.806 | 0.823 |
| **+ agent with exclusion check and guardrails** | **0.917** | **0.318** | **0.769** | **0.730** | **0.855** | **0.852** |

**What the columns mean**

- **recall single / multi:** did search find the gold clause? "Multi" questions need two or
  more clauses from different places, which is the hardest case.
- **exclusion recall:** did search find the clause that *limits* the answer?
- **citation accuracy:** do the cited clauses match the gold ones?
- **correctness / groundedness:** judged by a different model family: is the answer right, and is
  every claim backed by the shown text?

**How to read it**

- The agent is the big step: +3 correct answers over the control and +5.5 points of citation
  accuracy. It reads about 13 chunks, so its retrieval is scored at that size, not at top-5.
- Gaps of 2–3 answers are noise: rerunning the control with only a formatting change moved
  each column that much.
- Retrieval needs no API key: `run_eval --suite retrieval` reproduces offline.

<details>
<summary>Caveats, the top-20 ceiling, and what was tried and rejected</summary>

**Caveats.** On the retry-ladder row, five records hit a provider daily cap twice, so every
column but groundedness is a mean over 57. Its citation accuracy is the first measured after a
locator-matching fix (the generator writes `U+202F` where the corpus has a plain space); the two
rows above it understate theirs. Groundedness on the agent row is judged on 61, since the
guardrails stop one question before any excerpt is read; without guardrails the agent scores
0.871 correctness, 0.742 citation accuracy, 0.758 groundedness.

**The ceiling: the same single-shot search at top-20.**

| | top-5 | top-20 | gap |
|---|---|---|---|
| recall single | 0.708 | 0.875 | 4 questions |
| recall multi | 0.143 | 0.381 | 5 |
| exclusion recall | 0.500 | 0.731 | 6 |

**Built, measured, rejected.**

| | result | where |
|---|---|---|
| `ts_rank` keyword search | no IDF, so "insurance" outweighed clause numbers: +1 question, −7 | git history, `dc16829` |
| Qwen3-Reranker 0.6B | lost on every metric; 124 s per query | `archive/experiments/rerank.py` |
| gte-modernbert 150M | lost on every metric; 17 s per query | `archive/experiments/rerank.py` |

Exclusion recall fell as the reranker grew: asked *"does this answer the question"*, a
cross-encoder prefers the clause granting a benefit to the one cancelling it.

**Earlier, on 56 records** (not comparable to the table above):

- *Answer quality tracks retrieval.* All gold clauses found → correctness 0.933; some → 0.857;
  none → 0.300. Eight of the ten wrong answers had no gold clause in the top 5.
- *Clause-aware chunking beats fixed windows.* A 512-token chunker scored higher on single-hop
  (0.842 vs 0.737) only by reading 3.4× more text; at a matched budget it fell to 0.421, and it
  lost exclusion recall at every setting.

</details>

## Quickstart

```bash
pip install -e ".[agent,eval,dev]"
cp .env.example .env               # model keys; search needs none

python -m scripts.fetch_corpus     # e-Laws HTML; FSRA PDFs are hand-downloaded
python -m scripts.ingest           # → data/chunks/*.jsonl
python -m scripts.index            # → data/index/: chunks + vectors
python -m scripts.ask --agent "is physiotherapy covered after a minor injury?"
```

Embeddings are computed once on Colab (`notebooks/embed_colab.ipynb`); `scripts.index` only
stacks them, so no local GPU is needed.

Look at search results without any model call:

```bash
python -m insurance_rag.retrieval.search "minor injury" -k 10 --text
```

Re-run the evaluation:

```bash
python -m evals.run_eval --suite retrieval --config my_row --misses          # single-shot, free
python -m evals.run_agent_eval --suite retrieval --config my_agent_row       # agent, free
python -m evals.run_agent_eval --suite generation --config my_agent_row      # answers + judges, ~$0.20
```

## Project layout

```
insurance_rag/
  ingest/        documents → chunks (HTML and PDF readers, splitter, role tags)
  retrieval/     in-memory index, hybrid search, query encoder
  agent/         the graph, planner, tools, guardrails, web supplement
  generation/    answer prompt, citation rendering
  providers.py   model endpoints (Vertex AI, Groq, Gemini)
  config.py      every setting, overridable with IRAG_* in .env
scripts/         fetch_corpus → ingest → index → ask
evals/           golden set, scorers, result history
docs/            design docs (below)
archive/         finished or replaced work, kept for reference
```

## Docs

| Doc | Read it for |
|---|---|
| [agent_architecture.md](docs/agent_architecture.md) | how the agent, guardrails and web supplement work, layer by layer |
| [system_design.md](docs/system_design.md) | the public deployment on AWS: architecture, costs and order of work |
| [unit_economics.md](docs/unit_economics.md) | what a question, an eval run and a month cost |
| [plan.md](docs/plan.md) | the build plan, phase by phase, and the decisions behind it |
| [sourceMap.md](docs/sourceMap.md) | the corpus: sources, access and licence facts |
| [archive/](archive/README.md) | earlier plans, the first pipeline's build record, rejected experiments |

## Corpus and licence

Twenty public Ontario documents (the SABS, OAP 1, the Insurance Act, R.R.O. 664/668/676, OPCF
endorsements, FSRA guidelines), plus two **revoked** regulations kept deliberately as
distractors, because e-Laws serves repealed law at live URLs with no structural marker.

Source documents are not committed. `data/manifest.csv` records the URL, consolidation date,
status and licence note for each; `scripts/fetch_corpus.py` rebuilds the corpus from it.

Code is MIT. Ontario legislation is reproduced under King's Printer terms, which require
stating that this is **not an official version**. Every citation the system emits says so.
