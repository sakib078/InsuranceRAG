# System design — Phase 8 (draft)

How the agent goes public. Written in the
[Hello Interview delivery framework](https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery)
order: requirements, core entities, API, data flow, high-level design, deep dives. Then what changes
in this codebase and in what order. It replaces the first plan, now
`archive/docs/production_plan.md`.

**Decided:** models stay on Google Cloud (Vertex AI, with a $10 hard cap); everything else runs on
AWS free-tier services in `ca-central-1`; the web tier is on at launch; the demo is public, with a
daily spending cap of $0.15 (≈ 120–180 questions); search runs in memory and Postgres is removed
everywhere (local, CI and production).

---

## 1. Requirements

### Functional

- Ask a question about Ontario auto insurance in plain words; get a short answer with the
  provisions it rests on, or a refusal.
- Open each cited provision: its text, document, consolidation date and ontario.ca link.
- Under a refusal, see related public web pages, labelled unverified.
- Requests for advice, quotes or legal strategy are stopped politely (the guardrails).

**Out of scope:** accounts, chat history, file uploads, other provinces or insurance lines,
streamed answers.

### Non-functional

| quality | target |
|---|---|
| Correctness | every answer cites a provision or refuses; golden-set scores stay within noise of today's (0.855 correctness, 0.852 groundedness, 0.730 citation accuracy) |
| Cost | AWS: free-tier services only. Models: never above $0.15 a day |
| Privacy | personal data redacted before any model call or log; traces kept 30 days; no stored keys |
| Latency | answer within 30 s at p95 once warm (est.) |
| Availability | demo grade, no SLA; a failed dependency gives a clear error, never an invented answer |
| Abuse | per-IP rate limit, daily spending cap, 500-character question limit |

### Capacity — only the numbers that change the design

| | value | so |
|---|---|---|
| Traffic | ~100 questions a day, a few at once (est.) | one function, no queue |
| Corpus | 3,896 chunks; 1,024-dim vectors = 16 MB | the index fits in memory: search needs no database |
| Encoder | Qwen3-Embedding-0.6B, ~1.2 GB of weights | the function needs ~3 GB of memory (est.) |
| Compute | ~20 s × 3 GB = 60 GB-s per question (est.) | Lambda's 400,000 free GB-s a month cover ~6,600 questions |
| Model cost | $0.0008–0.0012 per question ([unit economics](unit_economics.md)) | 100 a day ≈ $3 a month |
| Logs | ~5 KB per question (est.) | ~15 MB a month, inside CloudWatch's free tier |

---

## 2. Core entities

| entity | holds |
|---|---|
| Question | redacted text, request id |
| Provision (chunk) | locator, document, role, text, consolidation date — the unit of search and of citation |
| Answer | state (answered, refused, stopped), text, citations, notes, disclaimer |
| Web result | title, URL, date, passages; always unverified |
| Trace | one per request: guard decision, chunks cited, tokens, cost, latency, outcome |
| Spend counter | dollars spent on models today |
| Rate window | hashed IP, time window, count, expiry |

---

## 3. API

```
GET  /              the demo page (cached by CloudFront)
GET  /api/health    {"status": "ok", "index": "<version>", "chunks": 3896}
POST /api/ask       {"question": "Is physiotherapy covered after a minor injury?"}
```

```json
{
  "request_id": "…",
  "state": "answered",
  "answer": "<plain-language answer, a [locator] after each statement>",
  "citations": [
    {"locator": "<locator>", "document": "<title>", "url": "<ontario.ca link>",
     "consolidated": "<date>", "text": "<provision text>"}
  ],
  "web": null,
  "notes": [],
  "disclaimer": "<fixed wording from policy_rules.json>"
}
```

| status | when |
|---|---|
| 400 | empty question, or over 500 characters |
| 429 | this IP is over its limit; `Retry-After` says when to come back |
| 503 | today's spending cap is reached, or the answer model is down |
| 504 | the whole run passed its deadline |

---

## 4. Data flow

**A question**

1. CloudFront forwards `POST /api/ask` to the function.
2. Rate limit and spending cap are checked in DynamoDB. Over either: 429 or 503, no model call.
3. `guard_input` redacts personal data and stops out-of-bounds questions (free).
4. Planner on Vertex (Gemini flash-lite) writes up to 3 sub-questions.
5. Search runs in memory: dense (exact cosine) + BM25, fused by RRF, plus the exclusion pass.
6. Answer on Vertex (gpt-oss-120b); citations verified; at most one retry.
7. After a refusal, the web tier searches DuckDuckGo and may summarise (Gemini flash-lite).
8. `guard_output` checks the answer and adds the disclaimer.
9. The real cost is added to today's counter, one trace line goes to CloudWatch, the answer returns.

**The index (offline, rare: the law is reconsolidated, not rewritten daily)**

ingest → chunk files → embed on Colab → build one index file (vectors, BM25, chunk metadata) →
private S3 → baked into the image by CI.

---

## 5. High-level design

```mermaid
flowchart LR
    user([Browser]) --> cf[CloudFront]
    cf -- "GET / (cached)" --> fn
    cf -- "POST /api/ask" --> fn["Lambda (function URL)<br/>FastAPI + agent<br/>encoder + in-memory index"]
    fn <--> ddb[("DynamoDB<br/>spend + rate counters")]
    fn --> logs["CloudWatch Logs<br/>traces, 30 days"]
    fn -- "keyless (WIF)" --> vertex["Google Cloud Vertex AI<br/>gpt-oss-120b, Gemini flash-lite"]
    fn --> ddg["DuckDuckGo<br/>web tier"]
    sched["EventBridge Scheduler<br/>warm-up + health, every 5 min"] --> fn
    s3[("S3<br/>index file")] --> gh["GitHub Actions<br/>tests, retrieval gate, build"]
    gh --> ecr[("ECR<br/>container image")]
    ecr --> fn
```

| piece | service | free allowance | after the free period |
|---|---|---|---|
| Edge, page cache | CloudFront | 1 TB and 10M requests a month, always free | $0 |
| API and agent | Lambda, container image, function URL | 1M requests and 400,000 GB-s a month, always free | $0 |
| Counters | DynamoDB, provisioned 5/5, TTL on | 25 GB, 25 read and 25 write units, always free | $0 |
| Traces, alarms | CloudWatch Logs and alarms | basic tier, always free | $0 |
| Warm-up, health ping | EventBridge Scheduler | always free at this volume | $0 |
| Image | ECR (private) | free-tier credits or allowance | ~$0.30 a month for ~3 GB (est.) |
| Index file | S3 (private) | free-tier credits or allowance | under $0.01 a month for ~30 MB (est.) |
| Models | Vertex AI (Google Cloud) | pay-per-token | capped daily |

This account is on AWS's credit plan, with about 80 days left (to around 2027-02-27). After that only
the always-free offers stay free, so ECR and S3 become the only AWS charges (est. ~$0.30 a month).

---

## 6. Deep dives

### 6.1 Where search runs — the main decision

| option | verdict |
|---|---|
| **A. Lambda container: encoder + in-memory index** | **recommended.** 16 MB of vectors is searched exactly in milliseconds with numpy, the same ranking as today's exact pgvector search. BM25 moves in-process. One artifact, no database to run, back up or pay for |
| B. One EC2 instance with ParadeDB (today's plan) | free-tier instances have 1 GB of memory; the encoder plus Postgres need ~4 GB, which is not free |
| C. RDS (managed Postgres) | free only while credits last (~$15 a month after, est.); has pgvector but not ParadeDB's BM25; a Lambda that reaches a private database loses internet access, which Vertex needs, unless a NAT gateway is added (~$33 a month, est.); and the encoder still needs a host |
| D. Vertex-hosted embeddings | removes the 1.2 GB model, but changes the measured encoder: re-embed and re-measure. Kept as the fallback if cold starts hurt |

**Hybrid search without Postgres.** Same two channels, same fusion; only where they run changes.

| | today | in memory |
|---|---|---|
| Dense | pgvector, exact cosine over 3,896 rows | one 3,896 × 1,024 matrix; a query is one matrix product, the same exact cosine, so ranks do not change |
| Keyword (BM25) | ParadeDB index inside Postgres | a BM25 index built from the same chunk text, with ParadeDB's tokenising and settings |
| Filters (role, document) | SQL `WHERE` | a ready-made yes/no list per role and per document |
| Fusion | `fuse()`: RRF, dense weight 1.0, keyword 0.7 | unchanged |

All of it is built once by `scripts/index.py` into one index file and loaded when the function
starts. Each search takes milliseconds; encoding the query is the slow part.

One expected difference: BM25's word statistics come from every row in today's table (4,762, across
collections), but only from the 3,896 clause chunks in memory. That can move a few ranks, so the
free retrieval rows are re-measured before anything ships.

### 6.2 Daily spending cap and rate limit

- **Cap in dollars, not tokens.** Every model call (planner, answer, web summary) reports its
  tokens; a usage callback prices them and adds them to the request's bill.
- **Check before, settle after.** Before the agent runs: today's total ≥ $0.15 → 503. After: the real
  cost is added with DynamoDB's atomic `ADD`. Overshoot is bounded by the questions already running
  (each ≤ ~$0.003).
- **Per IP:** a salted hash, not the raw address (an IP is personal information), counted per minute
  and per day; rows expire by TTL.
- **Backstops:** Google Cloud's $10 cap stops all model spend; an AWS budget alert watches the AWS
  side. WAF rate rules are not in the always-free tier, so the limit lives in the app.

### 6.3 Calling Vertex AI from AWS without keys

Workload Identity Federation: Google Cloud trusts the function's AWS role and swaps its short-lived
AWS credentials for a Google token. The function ships a credential config file that holds no
secret; `google.auth.default()` reads it, so `providers.py` should not change (to verify in step 4).
CI deploys the same way: GitHub OIDC to an AWS role. No long-lived key exists anywhere.

### 6.4 Latency, timeouts and cold starts

- **Budget per question (est.):** planner 1–2 s, search under 1 s, answer 5–15 s, retry the same
  again, web tier 7–13 s. Worst case is over 30 s.
- **So no API Gateway:** it caps a request at about 30 s. A function URL allows up to 15 minutes;
  the function timeout is 60 s and the agent gets a 50 s deadline of its own (504 after).
- **Cold start:** loading torch and the encoder takes ~10–20 s (est.; measured in step 3). A
  scheduled ping every 5 minutes keeps one instance warm for ~1% of the free compute.
- **If traffic grows:** move the encoder to its own small function, so the long wait on Vertex is
  billed at low memory.

**Loading the encoder fast.** A cold start is mostly the encoder loading, so:

1. **The model ships inside the image.** No download from Hugging Face on a cold start
   (`HF_HUB_OFFLINE=1`).
2. **It loads once, when the function starts,** and every later question reuses it.
3. **It loads in half precision (bf16),** the format it is published in: half the memory and load
   time of the default. The tiny change in query vectors is checked by step 1's retrieval row.
4. **The warm-up ping encodes one dummy query,** so a real question is never the model's first.
5. **CPU threads match the memory size.** Lambda gives about 1 CPU per 1.77 GB; step 3 compares
   3 GB with 4 GB.
6. **If it is still slow:** convert the model to ONNX with 8-bit weights. The image drops torch, and
   loading and encoding get faster. One conversion on Colab, then the retrieval row again.

Not used: SnapStart (no container images) and provisioned concurrency (not free). Lambda allows
10 s to start; a longer start still works, but finishes during the first question.

### 6.5 Privacy and retention

- Redaction happens before any model call, web query or log line (unchanged).
- CloudWatch's log group keeps traces 30 days, then deletes them.
- LangSmith tracing is off in production; CloudWatch holds the trace.
- Region `ca-central-1`. Vertex's endpoint is global, which the privacy note on the page states.

### 6.6 Deploys and the quality gate

- **Every PR:** `ruff` and `pytest`. No database, no keys.
- **On `main`:** the retrieval row against the in-memory index (index from S3, encoder from
  Hugging Face, both cached). A recall drop beyond the noise fails the build. Then build, push to
  ECR and update the function.
- **Before a release, by hand:** the generation row (~$0.20).
- **Infrastructure as code:** one AWS SAM template.

### 6.7 When things fail

| failure | what the user sees |
|---|---|
| Planner model down | fallback model; then the question is searched alone |
| Answer model down | 503 "temporarily unavailable", never a made-up refusal |
| DuckDuckGo blocks AWS addresses | the web block is left out; the refusal still shows |
| Daily cap reached | 503 with "come back tomorrow" |
| Run too slow | 504 |
| DynamoDB unavailable | fail closed: 503 (no counter, no spend) |

---

## 7. Adapting the codebase

Unchanged: the agent graph, guardrails, citation verifier, evaluators and golden set.

| area | today | change | files |
|---|---|---|---|
| Search backend | Postgres: pgvector + ParadeDB BM25 | in-memory index loaded once; the same `search_with_scores` / `search_sparse` signatures, so `search.py`'s callers do not change | new `retrieval/memory.py`; `search.py`; remove `sparse.py` and the PGVector half of `store.py` |
| Index build | `scripts/index.py` inserts into Postgres; `migrate_bm25.py` | `scripts/index.py` writes one index file per encoder and chunking | `scripts/index.py`; delete `scripts/migrate_bm25.py` |
| Config | `postgres_dsn` required to start anything | dropped; `index_dir` added | `config.py`, `.env.example` |
| Dependencies | one install for ingest and serve | `ingest` extra (docling, pymupdf, langchain-community) to keep the image small; drop langchain-postgres, psycopg, pgvector; add a BM25 library and boto3 | `pyproject.toml`, `requirements.txt` |
| API | none | FastAPI: page, `/api/ask`, `/api/health`; run deadline | new `api/app.py`, `api/page.html` |
| Limits | process-wide token budget, evals only | daily dollar cap and per-IP limit in DynamoDB; every model call priced | new `api/limits.py`; `providers.py` |
| Traces | `scripts/ask.py` appends to `data/traces.jsonl` | one shared trace builder; the CLI writes the file, the API logs one JSON line | new `insurance_rag/trace.py`; `scripts/ask.py` |
| Planner cache | written on every new question | off in the API (the image is read-only); evals keep it | `decompose.py` |
| Vertex sign-in | gcloud on your machine | keyless WIF config file | `infra/` |
| Web tier | ddgs + local SearXNG | ddgs only; SearXNG would need its own server | function settings |
| Packaging | none | one image: Lambda Python base + Lambda Web Adapter + encoder + index; runs the same under `docker run` | `Dockerfile`, `.dockerignore` |
| Infrastructure | none | function + URL, CloudFront, DynamoDB, log group, schedule, alarms, budget, IAM roles | `infra/template.yaml` |
| CI/CD | none | PR checks; on `main` the retrieval gate, build and deploy | `.github/workflows/` |
| Docs | README stack and quickstart start Postgres | they lose the Postgres step | `README.md` |

---

## 8. Order of work

Each step ships on its own and is checked before the next.

1. **In-memory search. Done** (`dc16829`). The k=15 and k=25 retrieval rows match exactly; the agent
   scores 0.917 / 0.364 / 0.769, against 0.917 / 0.318 / 0.769 before. The Postgres code is gone.
2. **API, page, limits, traces, deadline,** run locally. Done when `/api/ask` works against the
   real agent and tests cover 429, 503 and 504 (DynamoDB mocked).
3. **Container.** Done when `docker run` answers a question; measure memory and cold start, then
   set the function's memory.
4. **Keyless Vertex from AWS.** Done when the container, signed in as an AWS role, calls Vertex
   with no key.
5. **Deploy with SAM.** Done when the CloudFront URL answers, and the cap and rate limit trip in a
   test.
6. **CI/CD.** Done when a merge to `main` deploys and a recall drop fails the build.
7. **Operations and one measured row:** alarms, budget, warm-up; one generation row on the deployed
   setup (~$0.20) for the README.
8. **`SECURITY.md` and a short demo video.**

---

## 9. Open questions

None for now; every decision above is settled.
