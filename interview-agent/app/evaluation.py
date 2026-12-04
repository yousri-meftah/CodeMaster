"""After an AI interview: ask the LLM for a structured evaluation and store it in the backend."""

import json
import re
from typing import Any

import httpx
from loguru import logger

from app.config import AgentSettings
from app.prompts import build_evaluation_messages, scored_items

MIN_CANDIDATE_TURNS = 2


def _clamp_score(value: Any) -> int:
    try:
        return max(1, min(5, int(round(float(value)))))
    except (TypeError, ValueError):
        return 1


def _strings(value: Any, limit: int = 10) -> list[str]:
    if not isinstance(value, list):
        return []
    return [str(item).strip()[:300] for item in value if str(item).strip()][:limit]


def parse_evaluation(raw: str, topics: list[str]) -> dict[str, Any] | None:
    """Turn the model's reply into the backend's evaluation shape, or None if it is unusable."""
    match = re.search(r"\{.*\}", raw or "", re.DOTALL)
    if not match:
        return None
    try:
        data = json.loads(match.group(0))
    except ValueError:
        return None
    if not isinstance(data, dict) or not str(data.get("summary") or "").strip():
        return None

    scored = {}
    for item in data.get("topics") or []:
        if isinstance(item, dict) and str(item.get("topic") or "").strip():
            scored[str(item["topic"]).strip()] = item
    topic_rows = []
    for topic in topics or list(scored):
        item = scored.get(topic) or next((v for k, v in scored.items() if k.lower() == topic.lower()), None)
        topic_rows.append(
            {
                "topic": topic[:200],
                "score": _clamp_score(item.get("score")) if item else 1,
                "comment": str((item or {}).get("comment") or ("Not discussed." if not item else ""))[:1000],
            }
        )
    return {
        "summary": str(data["summary"]).strip()[:4000],
        "strengths": _strings(data.get("strengths")),
        "weaknesses": _strings(data.get("weaknesses")),
        "topics": topic_rows[:20],
        "overall_score": _clamp_score(data.get("overall_score")),
    }


async def generate_evaluation(
    settings: AgentSettings, context: dict[str, Any], conversation: list[tuple[str, str]]
) -> dict[str, Any] | None:
    if sum(1 for role, _ in conversation if role == "candidate") < MIN_CANDIDATE_TURNS:
        return None
    body: dict[str, Any] = {
        "model": settings.LLM_MODEL,
        "messages": build_evaluation_messages(context, conversation),
        "temperature": 0.2,
        "max_tokens": 1500,
        "response_format": {"type": "json_object"},
    }
    if settings.LLM_REASONING_EFFORT:
        body["reasoning_effort"] = settings.LLM_REASONING_EFFORT
    url = settings.LLM_BASE_URL.rstrip("/") + "/chat/completions"
    headers = {"Authorization": f"Bearer {settings.LLM_API_KEY}"}
    async with httpx.AsyncClient(timeout=180.0) as client:
        for attempt in range(2):
            try:
                resp = await client.post(url, json=body, headers=headers)
                resp.raise_for_status()
                content = resp.json()["choices"][0]["message"].get("content") or ""
            except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
                logger.warning(f"Evaluation request failed (attempt {attempt + 1}): {exc}")
                continue
            evaluation = parse_evaluation(content, scored_items(context))
            if evaluation:
                return evaluation
            logger.warning(f"Evaluation reply was not usable JSON (attempt {attempt + 1})")
    return None
