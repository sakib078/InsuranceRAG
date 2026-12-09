# First RAG iteration — three phases

## Context

`insurance_rag/ingest/pdf.py` and `webpages.py` exist but are empty; `retrieval/` and
`generation/` are bare `__init__.py`. Everything upstream is done: `schema.py` defines the
`Chunk` contract, `corpus/manifest.py` loads the 11-row v1 manifest, `config.py` carries the
encoder specs and chunking knobs, `scripts/fetch_corpus.py` fetches e-Laws.

Goal: a working non-agentic RAG pipeline — question in, cited answer out — built in three
phases with clean seams. No agent, no eval harness, no hybrid retrieval, no reranker in this
iteration; each of those slots into a named place below. Strictly LangChain ecosystem.

Locked from `docs/plan.md`: Postgres 16 + pgvector as the store, Qwen3-Embedding-0.6B's
tokenizer as the reference for `token_count`, citations render full provenance.

## Decisions taken in this session

| | Choice |
|---|---|
| Web | `WebBaseLoader` live against `source_url` — no per-page code changes |
| PDF | `DoclingLoader` primary; `PyMuPDFLoader` alongside for page numbers + scanned-page flag |
| Splitter | Structure split first, `RecursiveCharacterTextSplitter` as the size enforcer |
| Store | `langchain-postgres` `PGVector`, dense only; tsvector/GIN sibling table deferred |
| Phases | 1 ingestion (chunk → embed → index) → 2 retrieval → 3 generation |
| Short chunks | Prepend a context header to the embedded text; never merge provisions |

### Two things flagged before starting

1. **Live `WebBaseLoader` makes runs network-dependent.** Mitigated: the fetched HTML is
   written to `data/raw_html/{doc_id}.html` and read from there unless `--refresh` is passed.
   Keeps the manifest's `sha256` meaningful.
2. **`RecursiveCharacterTextSplitter` alone cannot satisfy `Chunk`.** `LOCATOR_RE` demands
   `"<cite> s. <path>"`, so a blind character split fails `__post_init__` on every chunk. It is
   used as the *second* stage only — see Phase 1, Step 3.

---

## Phase 1 — Ingestion — built

Output: `data/chunks/{doc_id}.jsonl`, one validated `Chunk` per line (Steps 1–5), then the
Postgres index built from those files (Steps 6–7). Embedding and indexing are ingestion: they run
once, offline, and nothing on the query path writes to the store.

![Phase 1 — ingestion flow](Images/rag_phase1_ingestion.svg)

*The pipeline as it stands now, including the BM25 index added in iteration 2.*

### Step 1 — `insurance_rag/ingest/webpages.py`

```
load_web(row: ManifestRow, *, refresh: bool = False) -> list[Document]
```

e-Laws markup is fully structured, so the DOM is walked directly rather than regexed over
flattened text. `p.section-e` / `p.subsection-e` / `p.definition-e` (and the un-suffixed
statute variants `section`, `subsection`, plus the `S`/`Y` prefixed forms) open a new unit;
`p.clause-e`, `p.paragraph-e`, `p.subpara-e` and friends append to the open one.

- `partnum` / `heading1` / `heading2` / `headnote` occupy four ancestor slots, each one
  clearing the deeper slots — that is what makes `ancestor_path` correct rather than cumulative.
- The table of contents **is itself a `<table>`**, and its rows carry `p.table-e` like real
  data tables do. Tables containing a `p[class^="TOC"]` are dropped; the rest are emitted whole
  as pipe-delimited markdown and never split.
- `WebBaseLoader` fetches live and caches to `RAW_HTML_DIR`; the cache is read on later runs.

**Granularity: one unit per subsection, not per clause.** A clause read alone
(`"(a) the named insured;"`) is meaningless — it needs its subsection stem. Each defined term
gets its own unit, keyed `s. 3(1) “accident”`, which is the spec's separate definition index.

### Step 2 — `insurance_rag/ingest/pdf.py`

```
load_pdf(row: ManifestRow) -> list[Document]
```

- `DoclingLoader(export_type=MARKDOWN)` — layout-aware, so OAP 1's two columns do not
  interleave and its coverage tables survive whole. `manifest.csv` records the column x-starts
  that make naive extraction fail.
- `PyMuPDFLoader` alongside, for two things only: a page-number lookup for `Chunk.page`, and
  flagging pages under `SCANNED_PAGE_CHARS` (Reg 668's ~40 diagram images) so they are skipped
  rather than indexed as empty chunks.
- `MarkdownHeaderTextSplitter` over Docling's markdown splits on `#`…`####`. OAP 1's 164-entry
  embedded TOC puts the clause number in the heading (`"1.8 Who and What We Won't Cover"`), so
  the locator is read, not guessed. FSRA guidelines have no numbering and fall back to the
  heading text, which still satisfies `LOCATOR_RE`.

### Step 3 — `insurance_rag/ingest/split.py`

**Stage A** is Steps 1–2 above: they produce the locator and the ancestor path.

**Stage B — size enforcement**

```python
RecursiveCharacterTextSplitter.from_huggingface_tokenizer(
    reference_tokenizer(),                                   # Qwen3, Deviation 5
    chunk_size=settings.max_chunk_tokens - HEADER_ALLOWANCE, # 800 - 64
    chunk_overlap=OVERLAP_TOKENS,                            # 120, ~15%
    separators=["\n\n", "\n", ". ", "; ", " ", ""],
)
```

- Applied **only to units over the budget**. Sub-chunks inherit the parent locator with a
  ` #2`, ` #3` suffix, so a citation still resolves to one provision.
- Tables are never passed to Stage B — a table split across three chunks is unretrievable.
- Units under `min_chunk_tokens` are **not merged with a neighbour**. Merging two provisions
  into one chunk breaks the one-provision-one-citation contract the project rests on.

**The context header.** Measured on the 5 e-Laws documents: 2,595 of 2,610 chunks fall under
the 400-token floor — subsection-level provisions are simply short (s.31(1) is ~90 tokens), and
short text embeds poorly. Rather than merge, each chunk's embedded text is prefixed with its
own provenance and heading trail:

```
Statutory Accident Benefits Schedule (O. Reg. 34/10) — PART VII GENERAL EXCLUSIONS > Circumstances in which certain benefits not payable
O. Reg. 34/10 s. 31(1):
The insurer is not required to pay an income replacement benefit, …
```

The chunk stays one provision, the locator stays exact, and the bi-encoder gets ~40 tokens of
context it otherwise had none of. `HEADER_ALLOWANCE` reserves room for it inside the ceiling.

### Step 4 — `insurance_rag/ingest/roles.py`

`classify_role(text, ancestor_path, locator)` — rules only, no LLM pass in this iteration.
Definition first (a `“term” means` match or a quoted locator), then heading match, then trigger
phrases. Per `manifest.csv`, OAP 1 uses the word "exclusion" **twice in 68 pages**, so the
exclusion triggers are `"won't cover"`, `"not covered"`, `"does not apply"`,
`"is not required to pay"` — never the literal word alone.

`harvest_terms()` collects every term the corpus defines for itself; `defined_terms_in()` tags
each chunk with the ones it mentions.

### Step 5 — `scripts/ingest.py`

`python -m scripts.ingest [--doc-id X] [--refresh]`. Iterates the v1 manifest rows, routes on
`row.access`, builds `Chunk` objects (which self-validate), writes JSONL, and prints a
per-document count, median/max token count, and role histogram.

**Dependencies added:** `langchain-core`, `langchain-community`, `langchain-text-splitters`,
`langchain-docling` (which pulls `docling`, `pypdfium2`, `torchvision`, `rapidocr` and
downloads ~500 MB of layout models on first run).

### Step 6 — Postgres

Postgres 16 with pgvector, reached through `settings.postgres_dsn` (the psycopg3 form).
Sparse retrieval also needs ParadeDB's `pg_search`, which the stock pgvector image does not
carry (`retrieval/sparse.py`).

### Step 7 — Embed and index: `insurance_rag/retrieval/store.py`, `scripts/index.py`

The code sits in `retrieval/store.py` because the query path reads the same store; only its
writes are ingestion.

- `embeddings()` → `HuggingFaceEmbeddings(model_name=settings.bi_encoder_model)`, normalised.
  Chunk text, context header included, is embedded with no prompt.
- `add_chunks(chunks)` → `Document(page_content=chunk.text, metadata={every other field})`.
  The row id is `chunk_id` (prefixed with the encoder for every encoder except qwen3), so
  re-indexing upserts instead of duplicating.
- `vector_store()` → `PGVector`, one collection per encoder and chunking, so the Deviation 8
  bake-off can hold both indexes side by side over byte-identical chunks.
- `scripts/index.py` reads `data/chunks/*.jsonl` and calls `add_chunks`. Idempotent.
- `scripts/migrate_bm25.py` (added in iteration 2) builds the BM25 index on the same table.
  Idempotent; it checks the index it built really is `bm25`.

**Dependencies:** `langchain-postgres`, `langchain-huggingface`.

### Phase 1 results

| Document | Chunks | Median tokens | Max |
|---|---|---|---|
| `sabs-o-reg-34-10` | 395 | 148 | 773 |
| `auto-insurance-rro-664` | 129 | — | 749 |
| `fault-rules-rro-668` | 64 | — | 305 |
| `court-proceedings-o-reg-461-96` | 43 | — | 519 |
| `insurance-act-part-vi` | 1,979 | — | 827 |
| `fsra-minor-injury-guideline` | 52 | 130 | 659 |

Verified: `s. 31(1)` lands under `PART VII GENERAL EXCLUSIONS` and classifies `exclusion`;
`s. 3(1) “accident”` classifies `definition` and carries its own defined terms.

**Known open items.**

- `insurance-act-part-vi` produces 1,979 chunks because the fetch returns the whole Act, not
  just Part VI. This is the pre-existing `BLOCKED ON STEP 3` note in `manifest.csv`.
- `harvest_terms` runs over whatever documents the invocation loaded, so a `--doc-id` run tags
  different `defined_terms` than a full run. Fix: persist the term set to
  `data/chunks/_terms.json` on a full run and reuse it.

---

## Phase 2 — Retrieval

Reads the index Phase 1 built. Nothing here writes to Postgres.

![Phase 2 — retrieval flow](Images/rag_phase2_retrieval.svg)

*The pipeline as it stands now: dense and BM25 fused by weighted RRF, as built in iteration 2.
The steps below are the iteration-1 record.*

### Step 1 — `insurance_rag/retrieval/store.py` (query side)

- `embeddings()` embeds the query with Qwen3's *query* prompt; bge-m3 defines none.
- `vector_store()` opens the collection Phase 1 wrote, and `to_chunk()` rebuilds a validated
  `Chunk` from a returned row.

### Step 2 — `insurance_rag/retrieval/search.py`

```
search_corpus(query, *, role_filter=None, doc_filter=None, k=settings.rerank_top_k) -> list[Chunk]
```

Dense-only for this iteration: `similarity_search_with_score` plus a PGVector metadata filter on
`chunk_role` / `doc_id`. Returns `Chunk` objects, not `Document`s, so Phase 3 and the future
agent share one type.

**This is the seam for everything deferred.** Sparse `ts_rank` candidates, RRF fusion, and the
cross-encoder rerank all land inside `search_corpus` without changing its signature.

**Verify:** with one document indexed (Phase 1, Step 7), query `"minor injury"` and `"s. 31"`.
The second scoring badly is expected, and is exactly the evidence for adding sparse later —
record it, don't fix it.

---

## Phase 3 — Generation — built

![Phase 3 — generation flow](Images/rag_phase3_generation.svg)

*The pipeline as it stands now: a two-rung ladder (k = 5, then 25), a token budget, and the
revoked-law marker, all added after iteration 1.*

### Step 1 — `insurance_rag/generation/citations.py`

`render_citation(chunk, manifest_index)` using `by_doc_id()`, emitting the block fixed in
`docs/plan.md`:

```
O. Reg. 34/10, s. 31(1)(a) — Statutory Accident Benefits Schedule
Consolidated 2026-07-01 · ontario.ca/laws/regulation/100034
Not an official version.
```

`status == REVOKED` renders a revoked badge — a safety field, not bookkeeping. FSRA rows link,
never rehost. `licence_lines()` emits one note per distinct source behind an answer.

### Step 2 — `insurance_rag/generation/chain.py`

LCEL: `search_corpus` → `format_context` (each chunk prefixed with its locator, so the model can
only cite what it was given) → `ChatPromptTemplate` → `ChatGroq(model=settings.generation_model)`
→ output parser.

The system prompt encodes the contract, not politeness: never phrase an answer as a
recommendation, cite every clause used, and refuse with "this corpus does not address that"
when context is empty or off-topic. Two of the spec's three answer states are reachable here;
the web tier stays off (`enable_web_fallback=False`).

**Open-weight model, no Anthropic credits.** `openai/gpt-oss-120b` served by Groq's free tier.
`_model()` is the only place the provider appears; `IRAG_GENERATION_MODEL` swaps the model with
no code change. `temperature=0`, so the same question gives the same answer — Phase 4 diffs
these against a golden set. Later changed: `providers.chat_model` replaced `ChatGroq`, and the
measured rows since the Vertex control run on Vertex AI, pay-per-token.

### Step 3 — `scripts/ask.py`

`python -m scripts.ask "is physiotherapy covered after a minor injury?"` → answer, citation
blocks, licence line. Appends one JSON line per query to `settings.trace_log_path`.

**Dependency:** `langchain-groq`.

**Verify:** the spec's three demo shapes — a covered claim, a question whose answer turns on an
exclusion, and an off-corpus question. The third must refuse. Open every citation by hand once
against ontario.ca to confirm the locator is real.

### Phase 3 results

`"is physiotherapy covered after a minor injury?"` refused at k=5 and answered correctly at
k=20, citing `s. 40(1)`, the MIG treatment blocks, and `s. 38(12)`. The refusal was honest: the
five nearest chunks were all *adjacent* to the answer (s.40 is fee mechanics, s.3(1) is the
definition) without containing it. Dense-only ranking, not generation, was the bottleneck —
which is the same finding as `"s. 31"` from Phase 2, arriving by a different route.

**Two mechanisms came out of that run.**

- **The retry ladder.** `LADDER = (rerank_top_k, fusion_top_k, dense_top_k)` — `(5, 20, 50)`,
  reusing knobs that already exist rather than adding a new one. `answer()` walks it and stops
  at the first non-refusal, so a refusal is only believed once all three widths have refused.
  Cost: a genuinely off-corpus question now spends three model calls instead of one.
  Later changed: the k=50 rung returned HTTP 413 on the free tier, so the ladder is now `(5, 25)`.
- **Cited sources only.** `cited(text, chunks)` keeps the chunks whose locator appears verbatim
  in the answer. Rule 2 makes that a substring match, and it handles the model's combined
  `[A; B]` form for free. Before this, a k=20 run printed twenty citation blocks under a
  six-clause answer. A cited-nothing answer falls back to the full set — that is a prompt
  failure, not a reason to publish an answer with no provenance.

---

## What this iteration deliberately leaves out

Golden set and recall@5, sparse + RRF + cross-encoder rerank, the LangGraph coverage loop with
its mandatory exclusion edge, `resolve_definition` / `fetch_neighbors` / `list_documents`,
FastAPI, and deployment. Phase 2 Step 2 is the single seam all of the retrieval work returns to.

`docs/plan.md` locks "golden set **before** any retrieval code". This iteration knowingly
inverts that to get one end-to-end path running first — flagged because it is a locked decision
to reverse or keep deliberately, not by accident.

---

## Future considerations for Phase 2 — retrieval

Two things that belong to the Phase 2 seam, both deferred on a measurement rather than a
preference. Neither is in the shipped pipeline.

### A cross-encoder rerank

Built in iteration 2, measured, and removed. Over the same golden set and the same fused
candidate pool, neither arm beat dense-only on any metric:

| configuration | single | multi | exclusion | latency |
|---|---|---|---|---|
| dense only | 0.737 | 0.050 | 0.450 | ~0.5s |
| + gte-modernbert 150M | 0.684 | 0.100 | 0.400 | ~17s |
| + Qwen3-Reranker 0.6B | 0.737 | 0.000 | 0.300 | ~124s |

Exclusion recall fell monotonically with model size — a coverage clause and the exclusion that
cancels it are near-identical in wording, and a reranker asked *"does this answer the question"*
prefers the grant over the limit. Naming exclusions in the instruction was not enough.

**Why it may still be worth revisiting.** Both arms were measured on a pool built by `ts_rank`,
which was later shown to be actively harmful and replaced by BM25 — so they reranked a noisier
candidate set than today's. And the headroom is real: at top-20 the pipeline reaches
**0.875 / 0.381 / 0.731** against top-5's 0.708 / 0.143 / 0.500, meaning fifteen
question-metric pairs sit at ranks 6–20, retrieved but not ranked high enough to reach the
model. That is exactly what reordering can buy, and its hard ceiling.

The open question is whether a reranker can collect that without demoting exclusions again.
Code and full numbers are in `archive/experiments/rerank.py`.

### An ANN vector index — HNSW or IVFFlat

pgvector offers two index types. **Both are approximate**, despite IVFFlat often being described
as exact — "Flat" means full vectors are stored inside each cluster, not that the search is
exhaustive. IVFFlat partitions vectors by k-means and probes only the nearest `probes` clusters;
a true neighbour in an unprobed cluster is simply never seen.

| | How it searches | Build | Recall | Query cost |
|---|---|---|---|---|
| **None — today** | sequential scan, every vector compared | — | **100%** | O(n) |
| **IVFFlat** | k-means clusters, probe the nearest few | fast; needs data present to train | tunable via `probes`, ~90–98% | O(n / lists × probes) |
| **HNSW** | multi-layer proximity graph, greedy descent | slow, memory-hungry | best at equal speed, ~95–99% | ~O(log n) |

**Neither is added**, for three reasons:

1. **It buys latency we do not need, with recall we cannot spare.** 3,896 chunks × 1024 dims ×
   4 bytes ≈ **16 MB** — it fits in shared buffers, and a sequential scan over it is
   single-digit milliseconds and exactly correct. Every point of ANN recall lost is a gold
   clause that silently stops being retrievable, and this project's measured headline is that
   retrieval failure causes 8 of 10 wrong answers.
2. **It would confound the baseline.** 0.737 was measured under exact search. Adding a lossy
   index alongside a retrieval change mixes two variables into one delta.
3. **IVFFlat is degenerate at this size.** The usual heuristic `lists ≈ rows / 1000` gives
   **4 clusters** for this corpus — four centroids over 3,896 legal provisions is not a
   partition of anything.

**When this stops being deferred.** Exact search is O(n), so the trigger is corpus size, not
time. Around **10⁵ chunks** a scan starts showing up next to the encoder call; past **10⁶** it
dominates. The realistic path there is a national corpus, or ingesting LAT/AABS decisions. At
that point: `CREATE INDEX … USING hnsw (embedding vector_cosine_ops)` — HNSW over IVFFlat
because it does not need retraining as the corpus grows — then **re-run the retrieval suite and
record the recall lost**. An ANN index is a measurable regression, and shipping it unmeasured
would undo the point of the harness.

---

## How a question actually flows

`scripts/ask.py` calls `answer()`, and everything else hangs off that one function.

**1. Retrieve** — `chain.py`, inside `answer()`

```python
chunks = search_corpus(question, k=width)
```

`search_corpus` embeds the question with Qwen3's *query* prompt, runs a dense search in pgvector
and a BM25 search, fuses the two by reciprocal rank, and hands back `Chunk` objects — not
`Document`s. One type flows through generation and the agent.

**2. Augment** — `format_context()`

```python
return "\n\n".join(f"[{c.locator}]\n{c.text}" for c in chunks)
```

Each excerpt is stamped with its own locator:

```
[O. Reg. 34/10 s. 18(1)]
The sum of ... shall not exceed $3,500 ...

[SABS s. 3(1) “accident”]
...
```

The locator prefix is the whole trick. The model's only vocabulary of citations is what is
physically in the prompt, so rule 2 of the system prompt — *never cite a locator that is not in
the excerpts* — is checkable rather than aspirational.

**3. Prompt** — `SYSTEM` and `USER` in `chain.py`

Two messages: the five rules, then `{context}` + `{question}`. No conversation history, no
tools. One shot.

**4. Generate** — `_chain()`

```python
return prompt | _model() | StrOutputParser()
```

An LCEL pipe. `temperature=0`, so the answer is reproducible.

**5. Retry, or refuse for real** — the `LADDER` loop

If the answer comes back as the refusal, the same question runs again at a wider `k` — 5, then
25. Only after both does the refusal stand. Passing `-k` pins one width and skips
the ladder entirely, which is what you want when measuring.

**6. Return** — `Answer`

`Answer` carries the chunks alongside the text, filtered by `cited()` to the ones the answer
leans on. `ask.py` renders citation blocks from `result.chunks`, **never** from anything the
model wrote — so a hallucinated bracket in the prose cannot become a citation block. It can
only produce a claim with no source under it, which is visible.
