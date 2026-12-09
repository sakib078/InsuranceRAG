# Archive

Finished or replaced work, kept for reference and reuse. Nothing here is maintained or tested
against the current code.

| item | what it was | reuse |
|---|---|---|
| `docs/RAG_pipleline.md` | iteration 1's build record: ingestion, retrieval, generation, reranking | how the single-shot pipeline was built and measured |
| `docs/production_plan.md` | the first Phase 8 plan: one EC2 server with Docker Compose | replaced by `docs/system_design.md` |
| `docs/agentic_insurance_rag_spec.pdf` | spec v2, the source of `docs/plan.md` | the original requirements |
| `docs/sources.txt` | sign-up and reference links | — |
| `docs/Canadian … Research.md` | corpus and retrieval research; local only, not in git | background for the corpus |
| `docs/Images/` | the diagrams those docs use | — |
| `experiments/` | the rejected cross-encoder rerankers and `ts_rank` sparse search | rerun from the repo root as modules; they use the Postgres search code, so they stop running once Phase 8 removes it |
| `eval_rows/` | 11 earlier agent eval rows, the attempts before the current ones | every score is also in `evals/agent_results/history.jsonl` |
