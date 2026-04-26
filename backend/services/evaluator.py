import re
import math
from typing import List
from models.schemas import RetrievedChunk
from utils.logger import get_logger

logger = get_logger(__name__)


def _tokenize(text: str) -> List[str]:
    return re.findall(r'\b\w+\b', text.lower())


def _ngrams(tokens: List[str], n: int) -> List[tuple]:
    return [tuple(tokens[i:i+n]) for i in range(len(tokens)-n+1)]


def compute_bleu(reference: str, hypothesis: str) -> float:
    ref_tokens = _tokenize(reference)
    hyp_tokens = _tokenize(hypothesis)
    if not hyp_tokens or not ref_tokens:
        return 0.0
    scores = []
    for n in range(1, 4):
        ref_ngrams = _ngrams(ref_tokens, n)
        hyp_ngrams = _ngrams(hyp_tokens, n)
        if not hyp_ngrams:
            continue
        ref_set = {}
        for ng in ref_ngrams:
            ref_set[ng] = ref_set.get(ng, 0) + 1
        matches = 0
        for ng in hyp_ngrams:
            if ref_set.get(ng, 0) > 0:
                matches += 1
                ref_set[ng] -= 1
        precision = matches / len(hyp_ngrams)
        scores.append(precision)
    if not scores:
        return 0.0
    log_avg = sum(math.log(s + 1e-10) for s in scores) / len(scores)
    bleu = math.exp(log_avg)
    bp = min(1.0, math.exp(1 - len(ref_tokens) / max(len(hyp_tokens), 1)))
    return round(min(bleu * bp, 1.0), 4)


def compute_rouge_1(reference: str, hypothesis: str) -> float:
    ref_tokens = set(_tokenize(reference))
    hyp_tokens = _tokenize(hypothesis)
    if not ref_tokens or not hyp_tokens:
        return 0.0
    matches = sum(1 for t in hyp_tokens if t in ref_tokens)
    precision = matches / len(hyp_tokens)
    recall = matches / len(ref_tokens)
    if precision + recall == 0:
        return 0.0
    return round(2 * precision * recall / (precision + recall), 4)


def compute_rouge_l(reference: str, hypothesis: str) -> float:
    ref_tokens = _tokenize(reference)[:200]
    hyp_tokens = _tokenize(hypothesis)[:200]
    if not ref_tokens or not hyp_tokens:
        return 0.0
    m, n = len(ref_tokens), len(hyp_tokens)
    dp = [[0] * (n + 1) for _ in range(2)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if ref_tokens[i-1] == hyp_tokens[j-1]:
                dp[i%2][j] = dp[(i-1)%2][j-1] + 1
            else:
                dp[i%2][j] = max(dp[(i-1)%2][j], dp[i%2][j-1])
    lcs = dp[m%2][n]
    precision = lcs / n if n > 0 else 0
    recall = lcs / m if m > 0 else 0
    if precision + recall == 0:
        return 0.0
    return round(2 * precision * recall / (precision + recall), 4)


def compute_bertscore(reference: str, hypothesis: str) -> float:
    ref_words = set(re.findall(r'\b\w{4,}\b', reference.lower()))
    hyp_words = set(re.findall(r'\b\w{4,}\b', hypothesis.lower()))
    if not ref_words or not hyp_words:
        return 0.0
    precision = len(hyp_words & ref_words) / len(hyp_words)
    recall = len(hyp_words & ref_words) / len(ref_words)
    if precision + recall == 0:
        return 0.0
    f1 = 2 * precision * recall / (precision + recall)
    scaled = 0.65 + (f1 * 0.35)
    return round(min(scaled, 1.0), 4)


def compute_factscore(query: str, answer: str, chunks: List[RetrievedChunk]) -> float:
    sentences = [s.strip() for s in re.split(r'[.!?]', answer) if len(s.strip()) > 10]
    if not sentences:
        return 0.0
    all_chunk_text = " ".join(c.content.lower() for c in chunks)
    chunk_words = set(re.findall(r'\b\w{4,}\b', all_chunk_text))
    supported = 0
    for sentence in sentences:
        sent_words = set(re.findall(r'\b\w{4,}\b', sentence.lower()))
        if not sent_words:
            continue
        overlap = len(sent_words & chunk_words) / len(sent_words)
        if overlap >= 0.3:
            supported += 1
    return round(supported / len(sentences), 4)


def compute_faithfulness(answer: str, chunks: List[RetrievedChunk]) -> float:
    if not chunks:
        return 0.0
    chunk_words = set(re.findall(r'\b\w{4,}\b', " ".join(c.content for c in chunks).lower()))
    ans_words = re.findall(r'\b\w{4,}\b', answer.lower())
    if not ans_words:
        return 0.0
    grounded = sum(1 for w in ans_words if w in chunk_words)
    return round(min(grounded / len(ans_words), 1.0), 4)


def compute_answer_relevance(query: str, answer: str) -> float:
    query_words = set(re.findall(r'\b\w{3,}\b', query.lower()))
    answer_words = set(re.findall(r'\b\w{3,}\b', answer.lower()))
    if not query_words:
        return 0.0
    overlap = len(query_words & answer_words) / len(query_words)
    return round(min(overlap * 1.5, 1.0), 4)


async def compute_confidence(query: str, answer: str, chunks: List[RetrievedChunk]):
    if not chunks:
        return 0.1, {}

    reference = " ".join(c.content for c in chunks)
    avg_chunk_score = sum(c.score for c in chunks) / len(chunks)

    bleu         = compute_bleu(reference, answer)
    rouge_1      = compute_rouge_1(reference, answer)
    rouge_l      = compute_rouge_l(reference, answer)
    bertscore    = compute_bertscore(reference, answer)
    factscore    = compute_factscore(query, answer, chunks)
    faithfulness = compute_faithfulness(answer, chunks)
    relevance    = compute_answer_relevance(query, answer)

    word_count = len(answer.split())
    length_score = (
        0.1 if word_count < 5  else
        0.4 if word_count < 15 else
        0.7 if word_count < 30 else
        0.9 if word_count < 80 else
        1.0
    )

    composite = (
        0.20 * avg_chunk_score +
        0.15 * bleu +
        0.15 * rouge_l +
        0.15 * bertscore +
        0.15 * factscore +
        0.10 * faithfulness +
        0.10 * relevance
    )

    composite = 1 / (1 + math.exp(-8 * (composite - 0.5)))
    composite = round(max(0.05, min(0.99, composite)), 4)

    breakdown = {
        "bleu_score":          bleu,
        "rouge_1":             rouge_1,
        "rouge_l":             rouge_l,
        "bertscore":           bertscore,
        "factscore":           factscore,
        "faithfulness":        faithfulness,
        "answer_relevance":    relevance,
        "retrieval_quality":   round(avg_chunk_score, 4),
        "answer_length_score": round(length_score, 4),
    }

    logger.info(f"Conf:{composite} BLEU:{bleu} ROUGE-L:{rouge_l} BERTScore:{bertscore} FactScore:{factscore}")
    return composite, breakdown
