"""In-memory search: ParadeDB's tokenising, the BM25 formula, filters and exact cosine."""

import math

import numpy as np
import pytest

from insurance_rag.config import settings
from insurance_rag.retrieval import memory
from insurance_rag.retrieval.memory import BM25, Index, tokenize
from insurance_rag.retrieval.store import read_chunks


class FakeEncoder:
    """Embeds every query as one row of the identity matrix."""

    def __init__(self, row: int) -> None:
        self.row = row

    def embed_query(self, query: str) -> list[float]:
        return np.eye(6)[self.row].tolist()


@pytest.fixture
def idx(monkeypatch):
    chunks = read_chunks(settings.chunks_dir / "sabs-o-reg-34-10.jsonl")[:6]
    built = Index.build(chunks, np.eye(6, dtype=np.float32))
    monkeypatch.setattr(memory, "index", lambda: built)
    return built


def test_tokenize_matches_paradedb_default():
    """What ParadeDB's default tokenizer (pg_search 0.25.9) returned for this text."""
    text = "Insurer's s. 267.5(12) of O.Reg. 34/10, e.g. 1.8.2 — non-earner Benefits; Québec"
    assert tokenize(text) == [
        "insurer", "s", "s", "267", "5", "12", "of", "o", "reg", "34", "10",
        "e", "g", "1", "8", "2", "non", "earner", "benefits", "québec",
    ]


def test_bm25_follows_the_formula():
    bm25 = BM25(["income replacement benefit", "benefit benefit", "towing"])
    idf = math.log(1 + (3 - 2 + 0.5) / (2 + 0.5))
    norm = 1.2 * (1 - 0.75 + 0.75 * 2 / 2)
    scores = bm25.scores("Benefit")
    assert scores[1] == pytest.approx(idf * 2 * 2.2 / (2 + norm))
    assert scores[0] > 0 and scores[2] == 0


def test_build_refuses_misaligned_rows():
    with pytest.raises(ValueError):
        Index.build([], np.eye(2, dtype=np.float32))


def test_dense_is_exact_cosine(idx, monkeypatch):
    monkeypatch.setattr(memory, "embeddings", lambda: FakeEncoder(3))
    hits = memory.search_dense("any question", k=2)
    assert len(hits) == 2
    assert hits[0][0] == idx.chunks[3] and hits[0][1] == pytest.approx(0.0)


def test_sparse_returns_only_chunks_sharing_a_word(idx):
    word = tokenize(idx.chunks[1].text)[0]
    hits = memory.search_sparse(word, k=6)
    assert hits and all(word in tokenize(c.text) for c, _ in hits)
    assert [s for _, s in hits] == sorted((s for _, s in hits), reverse=True)
    assert memory.search_sparse("zzqxv", k=6) == []


def test_filters_apply_to_both_channels(idx, monkeypatch):
    monkeypatch.setattr(memory, "embeddings", lambda: FakeEncoder(0))
    target = idx.chunks[2]
    for search in (memory.search_dense, memory.search_sparse):
        hits = search(target.text, role_filter=[target.chunk_role], k=6)
        assert hits and all(c.chunk_role == target.chunk_role for c, _ in hits)
        assert search(target.text, doc_filter=["no-such-doc"], k=6) == []
