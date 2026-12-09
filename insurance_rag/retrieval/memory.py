"""In-memory search: exact cosine over one vector matrix, and BM25 over the same chunks."""

from __future__ import annotations

import math
import re
from collections import Counter
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import numpy as np

from insurance_rag.config import settings
from insurance_rag.retrieval.store import embeddings, read_chunks
from insurance_rag.schema import Chunk, ChunkRole

__all__ = [
    "BM25", "Index", "CHUNKS_FILE", "VECTORS_FILE",
    "index", "index_path", "search_dense", "search_sparse", "tokenize",
]

CHUNKS_FILE = "chunks.jsonl"
VECTORS_FILE = "vectors.npy"

#: ParadeDB's default tokenizer: lowercased runs of letters and digits, no stemming.
_WORD = re.compile(r"[^\W_]+")


def tokenize(text: str) -> list[str]:
    """Split as ParadeDB's default tokenizer does, so its BM25 scores carry over."""
    return _WORD.findall(text.lower())


class BM25:
    """Okapi BM25 with Tantivy's formula and defaults (k1 1.2, b 0.75)."""

    def __init__(self, texts: list[str], *, k1: float = 1.2, b: float = 0.75) -> None:
        counts = [Counter(tokenize(text)) for text in texts]
        lengths = np.array([sum(c.values()) for c in counts], dtype=np.float64)
        postings: dict[str, tuple[list[int], list[int]]] = {}
        for doc, terms in enumerate(counts):
            for term, tf in terms.items():
                ids, tfs = postings.setdefault(term, ([], []))
                ids.append(doc)
                tfs.append(tf)

        self.size = len(texts)
        self.k1 = k1
        self.norm = k1 * (1 - b + b * lengths / lengths.mean())
        self.postings = {
            term: (np.array(ids), np.array(tfs, dtype=np.float64))
            for term, (ids, tfs) in postings.items()
        }
        self.idf = {
            term: math.log(1 + (self.size - len(ids) + 0.5) / (len(ids) + 0.5))
            for term, (ids, _) in self.postings.items()
        }

    def scores(self, query: str) -> np.ndarray:
        """One score per text; 0 where no query term occurs."""
        total = np.zeros(self.size)
        for term in tokenize(query):
            if term in self.postings:
                ids, tf = self.postings[term]
                total[ids] += self.idf[term] * tf * (self.k1 + 1) / (tf + self.norm[ids])
        return total


@dataclass(frozen=True)
class Index:
    """Every chunk with its unit-length vector, role and document, row for row."""

    chunks: list[Chunk]
    vectors: np.ndarray
    roles: np.ndarray
    docs: np.ndarray
    bm25: BM25

    @classmethod
    def build(cls, chunks: list[Chunk], vectors: np.ndarray) -> Index:
        """Check the rows line up, then precompute what every search needs."""
        if len(chunks) != len(vectors):
            raise ValueError(f"{len(chunks)} chunks but {len(vectors)} vectors")
        roles = np.array([str(c.chunk_role) for c in chunks])
        docs = np.array([c.doc_id for c in chunks])
        return cls(chunks, vectors, roles, docs, BM25([c.text for c in chunks]))

    def keep(self, role_filter, doc_filter) -> np.ndarray:
        """True for the rows a search may return."""
        keep = np.ones(len(self.chunks), dtype=bool)
        if role_filter:
            keep &= np.isin(self.roles, [str(r) for r in role_filter])
        if doc_filter:
            keep &= np.isin(self.docs, list(doc_filter))
        return keep


def index_path() -> Path:
    """One index per encoder and chunking, as the Postgres collections were."""
    return settings.index_dir / settings.collection_name


@lru_cache(maxsize=1)
def index() -> Index:
    """Loaded once per process; `python -m scripts.index` writes it."""
    path = index_path()
    if not (path / VECTORS_FILE).exists():
        raise SystemExit(f"no search index at {path} - run `python -m scripts.index` first")
    return Index.build(read_chunks(path / CHUNKS_FILE), np.load(path / VECTORS_FILE))


def _top(scores: np.ndarray, keep: np.ndarray, k: int) -> np.ndarray:
    """Row numbers of the k highest scores among the kept rows, ties in index order."""
    rows = np.flatnonzero(keep)
    return rows[np.argsort(-scores[rows], kind="stable")[:k]]


def search_dense(
    query: str,
    *,
    role_filter: list[ChunkRole] | None = None,
    doc_filter: list[str] | None = None,
    k: int = settings.dense_top_k,
) -> list[tuple[Chunk, float]]:
    """Exact cosine distance, so lower is closer."""
    idx = index()
    similarity = idx.vectors @ np.asarray(embeddings().embed_query(query), dtype=np.float32)
    rows = _top(similarity, idx.keep(role_filter, doc_filter), k)
    return [(idx.chunks[i], float(1 - similarity[i])) for i in rows]


def search_sparse(
    query: str,
    *,
    role_filter: list[ChunkRole] | None = None,
    doc_filter: list[str] | None = None,
    k: int = settings.sparse_top_k,
) -> list[tuple[Chunk, float]]:
    """BM25 relevance; higher is better, and only chunks sharing a word with the query."""
    idx = index()
    scores = idx.bm25.scores(query)
    rows = _top(scores, idx.keep(role_filter, doc_filter) & (scores > 0), k)
    return [(idx.chunks[i], float(scores[i])) for i in rows]
