"""The query encoder and the chunk files it searches."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from insurance_rag.config import Encoder, settings
from insurance_rag.schema import Chunk

__all__ = ["embeddings", "read_chunks"]

#: Tuple fields are stored as JSON lists and have to be cast back on the way in.
_TUPLE_FIELDS = ("ancestor_path", "defined_terms")


@lru_cache(maxsize=1)
def embeddings():
    """The bi-encoder under test; queries get Qwen3's query prompt, documents do not."""
    from langchain_huggingface import HuggingFaceEmbeddings

    query_kwargs = {"normalize_embeddings": True}
    if settings.encoder is Encoder.QWEN3:  # bge-m3 defines no "query" prompt
        query_kwargs["prompt_name"] = "query"
    return HuggingFaceEmbeddings(
        model_name=settings.bi_encoder_model,
        encode_kwargs={"normalize_embeddings": True},
        query_encode_kwargs=query_kwargs,
    )


def read_chunks(path: Path) -> list[Chunk]:
    """Load one `data/chunks/{doc_id}.jsonl` back into validated `Chunk` objects."""
    chunks = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        record = json.loads(line)
        for field in _TUPLE_FIELDS:
            record[field] = tuple(record.get(field) or ())
        chunks.append(Chunk(**record))
    return chunks
