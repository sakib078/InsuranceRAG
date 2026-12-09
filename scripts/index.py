"""Build the search index from data/chunks/*.jsonl and their Colab vectors into data/index/."""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np

from insurance_rag.config import DATA_DIR, Chunking, settings
from insurance_rag.retrieval.memory import CHUNKS_FILE, VECTORS_FILE, Index, index_path
from insurance_rag.retrieval.store import read_chunks


def load_vectors(path: Path, chunk_ids: list[str]) -> np.ndarray:
    """One document's vectors, keyed to its chunks by id so a stale .npz cannot slip through."""
    with np.load(path) as data:
        ids, vectors = list(data["ids"]), data["vectors"]
    if ids != chunk_ids:
        raise SystemExit(f"{path.name}: ids do not match {path.stem}.jsonl - re-run the notebook")
    return vectors.astype(np.float32)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--embeddings", type=Path, default=DATA_DIR / "embeddings",
                        help="directory of {doc_id}.npz from notebooks/embed_colab.ipynb")
    parser.add_argument("--chunking", choices=("clause", "uniform"), default="clause")
    args = parser.parse_args()
    settings.chunking = Chunking(args.chunking)

    paths = sorted(p for p in settings.chunks_dir.glob("*.jsonl") if not p.name.startswith("_"))
    if not paths:
        raise SystemExit(f"no chunk files in {settings.chunks_dir}")

    lines, chunks, vectors = [], [], []
    for path in paths:
        npz = args.embeddings / f"{path.stem}.npz"
        if not npz.exists():
            raise SystemExit(f"missing {npz} - embed it in the notebook first")
        doc_chunks = read_chunks(path)
        vectors.append(load_vectors(npz, [c.chunk_id for c in doc_chunks]))
        chunks += doc_chunks
        lines += [line for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
        print(f"{path.stem:<40} {len(doc_chunks):>5} chunks")

    matrix = np.vstack(vectors)
    matrix /= np.linalg.norm(matrix, axis=1, keepdims=True)
    Index.build(chunks, matrix)  # fails here, not at serving time, if anything is off

    out = index_path()
    out.mkdir(parents=True, exist_ok=True)
    np.save(out / VECTORS_FILE, matrix)
    (out / CHUNKS_FILE).write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"{'TOTAL':<40} {len(chunks):>5} chunks -> {out}")


if __name__ == "__main__":
    main()
