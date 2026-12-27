"""Simple similarity engine: TF-IDF lexical cosine + word-shingle sequence overlap,
plus passage-level matching to show where text overlaps with the reference library.
"""

from __future__ import annotations

import math
import re
import unicodedata
from collections import Counter

WORD_RE = re.compile(r"[^\W_]+", re.UNICODE)
SENTENCE_RE = re.compile(r"(?<=[.!?])\s+")

# Weights for the document-level score. Lexical overlap carries more weight
# than sequence overlap so a few shared common words do not inflate the score.
LEXICAL_WEIGHT = 0.6
SEQUENCE_WEIGHT = 0.4

SHINGLE_SIZE = 3
PASSAGE_MIN_WORDS = 4
PASSAGE_THRESHOLD = 0.40
PASSAGE_LIMIT = 20

VERDICT_LOW = 0.20
VERDICT_HIGH = 0.45


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKC", text).lower()
    return text.replace("\u2019", "'").replace("\u2018", "'")


def tokenize(text: str) -> list[str]:
    return WORD_RE.findall(normalize(text))


def shingles(tokens: list[str], size: int = SHINGLE_SIZE) -> set[tuple[str, ...]]:
    if len(tokens) < size:
        return set()
    return {tuple(tokens[i : i + size]) for i in range(len(tokens) - size + 1)}


def containment(a: set, b: set) -> float:
    """Share of the shorter shingle set that also appears in the other one."""
    if not a or not b:
        return 0.0
    return len(a & b) / min(len(a), len(b))


def cosine_counts(a: Counter, b: Counter) -> float:
    if not a or not b:
        return 0.0
    dot = sum(value * b[term] for term, value in a.items() if term in b)
    norm_a = math.sqrt(sum(value * value for value in a.values()))
    norm_b = math.sqrt(sum(value * value for value in b.values()))
    if not norm_a or not norm_b:
        return 0.0
    return dot / (norm_a * norm_b)


def tfidf_vectors(token_lists: list[list[str]]) -> list[dict[str, float]]:
    n = len(token_lists)
    doc_freq: Counter = Counter()
    for tokens in token_lists:
        doc_freq.update(set(tokens))
    vectors = []
    for tokens in token_lists:
        counts = Counter(tokens)
        total = sum(counts.values()) or 1
        vector = {}
        for term, count in counts.items():
            idf = math.log((n + 1) / (doc_freq[term] + 1)) + 1.0
            vector[term] = (count / total) * idf
        vectors.append(vector)
    return vectors


def sparse_cosine(a: dict[str, float], b: dict[str, float]) -> float:
    if not a or not b:
        return 0.0
    dot = sum(weight * b[term] for term, weight in a.items() if term in b)
    norm_a = math.sqrt(sum(weight * weight for weight in a.values()))
    norm_b = math.sqrt(sum(weight * weight for weight in b.values()))
    if not norm_a or not norm_b:
        return 0.0
    return dot / (norm_a * norm_b)


def split_passages(text: str) -> list[str]:
    """Split a document into sentence-sized passages with collapsed whitespace."""
    text = text.replace("\r\n", "\n").replace("\r", "\n").strip()
    blocks = [block.strip() for block in re.split(r"\n\s*\n", text) if block.strip()]
    passages: list[str] = []
    for block in blocks:
        sentences = [s.strip() for s in SENTENCE_RE.split(block) if s.strip()]
        candidates = sentences if len(sentences) > 1 else [block]
        for candidate in candidates:
            cleaned = " ".join(candidate.split())
            if len(tokenize(cleaned)) >= PASSAGE_MIN_WORDS:
                passages.append(cleaned)
    return passages


def _verdict(score: float) -> str:
    if score >= VERDICT_HIGH:
        return "high"
    if score >= VERDICT_LOW:
        return "medium"
    return "low"


def analyze(text: str, documents: list[dict]) -> dict:
    """Compare `text` against reference `documents`.

    Each document needs: id, title, text, passages (list of strings).
    """
    query_tokens = tokenize(text)
    doc_tokens = [tokenize(doc["text"]) for doc in documents]

    vectors = tfidf_vectors(doc_tokens + [query_tokens])
    query_vector = vectors[-1]
    query_shingles = shingles(query_tokens)

    sources = []
    for index, doc in enumerate(documents):
        lexical = sparse_cosine(query_vector, vectors[index])
        sequence = containment(query_shingles, shingles(doc_tokens[index]))
        score = LEXICAL_WEIGHT * lexical + SEQUENCE_WEIGHT * sequence
        sources.append(
            {
                "id": doc["id"],
                "title": doc["title"],
                "score": round(score, 4),
                "verdict": _verdict(score),
                "lexical": round(lexical, 4),
                "sequence": round(sequence, 4),
                "word_count": len(doc_tokens[index]),
            }
        )
    sources.sort(key=lambda item: item["score"], reverse=True)

    # Precompute source passage features once.
    source_passages = []
    for doc in documents:
        for passage in doc["passages"]:
            tokens = tokenize(passage)
            if len(tokens) < PASSAGE_MIN_WORDS:
                continue
            source_passages.append(
                {
                    "source_id": doc["id"],
                    "source_title": doc["title"],
                    "text": passage,
                    "counts": Counter(tokens),
                    "shingles": shingles(tokens),
                }
            )

    matches = []
    for passage in split_passages(text):
        tokens = tokenize(passage)
        if len(tokens) < PASSAGE_MIN_WORDS:
            continue
        counts = Counter(tokens)
        passage_shingles = shingles(tokens)
        best = None
        best_score = 0.0
        for candidate in source_passages:
            lexical = cosine_counts(counts, candidate["counts"])
            sequence = containment(passage_shingles, candidate["shingles"])
            score = 0.5 * lexical + 0.5 * sequence
            if score > best_score:
                best_score = score
                best = candidate
        if best is not None and best_score >= PASSAGE_THRESHOLD:
            matches.append(
                {
                    "query": passage,
                    "source_id": best["source_id"],
                    "source_title": best["source_title"],
                    "source": best["text"],
                    "score": round(best_score, 4),
                }
            )

    matches.sort(key=lambda item: item["score"], reverse=True)
    matches = matches[:PASSAGE_LIMIT]

    doc_scores = [source["score"] for source in sources]
    top_passage = matches[0]["score"] if matches else 0.0
    overall = max(doc_scores + [top_passage]) if doc_scores else 0.0

    return {
        "score": round(overall, 4),
        "verdict": _verdict(overall),
        "word_count": len(query_tokens),
        "document_count": len(documents),
        "passage_threshold": PASSAGE_THRESHOLD,
        "sources": sources,
        "matches": matches,
    }
