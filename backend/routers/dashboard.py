from fastapi import APIRouter
from models.mongo import query_logs_col, documents_col

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/metrics")
async def metrics():
    logs = query_logs_col()
    docs = documents_col()
    total = await logs.count_documents({})

    pipeline = [{"$group": {
        "_id": None,
        "avg_confidence":   {"$avg": "$confidence"},
        "avg_loops":        {"$avg": "$loops_taken"},
        "avg_latency":      {"$avg": "$total_ms"},
        "total_updates":    {"$sum": "$loops_taken"},
        "success":          {"$sum": {"$cond": ["$threshold_passed", 1, 0]}},
        "avg_bleu":         {"$avg": "$conf_breakdown.bleu_score"},
        "avg_rouge1":       {"$avg": "$conf_breakdown.rouge_1"},
        "avg_rougel":       {"$avg": "$conf_breakdown.rouge_l"},
        "avg_bertscore":    {"$avg": "$conf_breakdown.bertscore"},
        "avg_factscore":    {"$avg": "$conf_breakdown.factscore"},
        "avg_faithfulness": {"$avg": "$conf_breakdown.faithfulness"},
        "avg_relevance":    {"$avg": "$conf_breakdown.answer_relevance"},
    }}]

    agg = {}
    async for d in logs.aggregate(pipeline):
        agg = d

    model_usage = {}
    async for d in logs.aggregate([{"$group": {"_id": "$model", "count": {"$sum": 1}}}]):
        model_usage[d["_id"]] = d["count"]

    conf_history = []
    async for d in logs.find({}, {"confidence": 1}).sort("timestamp", -1).limit(20):
        conf_history.append(round(d.get("confidence", 0), 4))
    conf_history.reverse()

    recent = []
    async for d in logs.find(
        {},
        {"query": 1, "confidence": 1, "loops_taken": 1, "model": 1, "total_ms": 1, "threshold_passed": 1, "timestamp": 1, "conf_breakdown": 1}
    ).sort("timestamp", -1).limit(5):
        d["_id"] = str(d["_id"])
        if "timestamp" in d:
            d["timestamp"] = d["timestamp"].isoformat()
        recent.append(d)

    total_chunks = await docs.count_documents({})
    doc_ids = set()
    async for d in docs.aggregate([{"$group": {"_id": "$document_id"}}]):
        doc_ids.add(d["_id"])

    def safe(val, dec=4):
        if val is None: return 0.0
        return round(float(val), dec)

    return {
        "total_queries":    total,
        "avg_confidence":   safe(agg.get("avg_confidence")),
        "avg_loops":        safe(agg.get("avg_loops"), 2),
        "total_updates":    agg.get("total_updates") or 0,
        "total_documents":  len(doc_ids),
        "total_chunks":     total_chunks,
        "avg_latency_ms":   safe(agg.get("avg_latency"), 1),
        "success_rate":     round((agg.get("success") or 0) / max(total, 1) * 100, 1),
        "model_usage":      model_usage,
        "confidence_history": conf_history,
        "recent_queries":   recent,
        "avg_bleu":         safe(agg.get("avg_bleu")),
        "avg_rouge1":       safe(agg.get("avg_rouge1")),
        "avg_rougel":       safe(agg.get("avg_rougel")),
        "avg_bertscore":    safe(agg.get("avg_bertscore")),
        "avg_factscore":    safe(agg.get("avg_factscore")),
        "avg_faithfulness": safe(agg.get("avg_faithfulness")),
        "avg_relevance":    safe(agg.get("avg_relevance")),
    }
