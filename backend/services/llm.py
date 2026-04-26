import time
from typing import List
from models.schemas import RetrievedChunk
from utils.logger import get_logger

logger = get_logger(__name__)


def build_prompt(query: str, chunks: List[RetrievedChunk], iteration: int = 0) -> str:
    ctx = "\n\n---\n\n".join(
        f"[Source {i+1} | {c.source} | score:{c.score:.3f}]\n{c.content}"
        for i, c in enumerate(chunks)
    )
    note = ""
    if iteration > 0:
        note = f"\n\nNote: Iteration {iteration+1} - use enriched context for a better answer."

    prompt = (
        "You are a helpful health assistant. Answer the question directly and clearly.\n"
        "RULES:\n"
        "- Give a direct, specific answer using facts from the context\n"
        "- Do NOT say the context is insufficient or you need more information\n"
        "- List specific symptoms, facts, steps from the context\n"
        "- Be helpful and informative"
        + note
        + "\n\nCONTEXT:\n"
        + ctx
        + "\n\nQUESTION: "
        + query
        + "\n\nAnswer with specific details from the context:"
    )
    return prompt


async def generate_answer(query: str, chunks: List[RetrievedChunk], model: str = "groq", iteration: int = 0):
    from config import settings
    prompt = build_prompt(query, chunks, iteration)
    t0 = time.time()
    answer = None
    used_model = model

    order = [model]
    for m in ["groq", "openai", "gemini", "claude"]:
        if m not in order:
            order.append(m)

    for m in order:
        try:
            if m == "groq" and settings.groq_api_key:
                answer = await _call_groq(prompt, settings.groq_api_key)
                used_model = "Llama 3.3 (Groq)"
                break
            elif m == "openai" and settings.openai_api_key and settings.openai_api_key.startswith("sk-"):
                answer = await _call_openai(prompt, settings.openai_api_key)
                used_model = "GPT-4o"
                break
            elif m == "claude" and settings.anthropic_api_key:
                answer = await _call_claude(prompt, settings.anthropic_api_key)
                used_model = "Claude Sonnet"
                break
            elif m == "gemini" and settings.gemini_api_key:
                answer = await _call_gemini(prompt, settings.gemini_api_key)
                used_model = "Gemini 1.5"
                break
        except Exception as e:
            logger.warning(f"Model {m} failed: {e}")
            continue

    if not answer:
        answer = "Unable to generate answer. Please check your API keys in the .env file."
        used_model = "none"

    ms = round((time.time() - t0) * 1000, 2)
    logger.info(f"Answer from [{used_model}] in {ms}ms ({len(answer.split())} words)")
    return answer, ms, used_model


async def _call_groq(prompt: str, api_key: str) -> str:
    import openai
    client = openai.AsyncOpenAI(api_key=api_key, base_url="https://api.groq.com/openai/v1")
    r = await client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": "You are a helpful health assistant. Always give direct, specific answers with facts from the provided context."},
            {"role": "user", "content": prompt}
        ],
        max_tokens=1024,
        temperature=0.2,
    )
    return r.choices[0].message.content.strip()


async def _call_openai(prompt: str, api_key: str) -> str:
    import openai
    client = openai.AsyncOpenAI(api_key=api_key)
    r = await client.chat.completions.create(
        model="gpt-4o",
        messages=[
            {"role": "system", "content": "You are a helpful health assistant. Always give direct, specific answers."},
            {"role": "user", "content": prompt}
        ],
        max_tokens=1024,
        temperature=0.2,
    )
    return r.choices[0].message.content.strip()


async def _call_claude(prompt: str, api_key: str) -> str:
    import anthropic
    client = anthropic.AsyncAnthropic(api_key=api_key)
    msg = await client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        system="You are a helpful health assistant. Always give direct, specific answers.",
        messages=[{"role": "user", "content": prompt}]
    )
    return msg.content[0].text.strip()


async def _call_gemini(prompt: str, api_key: str) -> str:
    import openai
    client = openai.AsyncOpenAI(
        api_key=api_key,
        base_url="https://generativelanguage.googleapis.com/v1beta/openai/"
    )
    r = await client.chat.completions.create(
        model="gemini-1.5-flash",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=1024,
        temperature=0.2,
    )
    return r.choices[0].message.content.strip()
