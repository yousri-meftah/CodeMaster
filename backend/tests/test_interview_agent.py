import pytest

from config import settings
from tests.test_interview import _create_admin, _create_problem, _create_recruiter

AGENT_SECRET = "test-agent-secret"


@pytest.fixture
def agent_secret(monkeypatch):
    monkeypatch.setattr(settings, "INTERVIEW_AGENT_SECRET", AGENT_SECRET)
    return {"X-Agent-Secret": AGENT_SECRET}


def _ai_payload(problems=None, topics=None, questions=None):
    return {
        "title": "AI Screening",
        "description": "Voice interview",
        "difficulty": "Medium",
        "duration_minutes": 45,
        "settings": {
            "mode": "ai",
            "ai_interviewer": {
                "role": "Backend developer",
                "topics": ["REST APIs", "  ", "SQL"] if topics is None else topics,
                "questions": ["Tell me about a bug you fixed.", ""] if questions is None else questions,
                "instructions": "Focus on trade-offs.",
                "languages": ["en", "fr", "xx"],
            },
        },
        "status": "active",
        "problems": problems or [],
    }


def _started_candidate(client, db_session, ai_mode=True):
    recruiter_headers = _create_recruiter(client, db_session)
    admin_headers = _create_admin(client, db_session)
    problem_id = _create_problem(client, admin_headers, suffix="agent")
    if ai_mode:
        payload = _ai_payload()
    else:
        payload = {**_ai_payload(), "settings": {}, "problems": [{"problem_id": problem_id, "order": 0}]}
    resp = client.post("/interviews/", json=payload, headers=recruiter_headers)
    assert resp.status_code == 200, resp.text
    interview = resp.json()
    candidates = client.post(
        f"/interviews/{interview['id']}/candidates",
        json={"emails": ["voice@example.com"]},
        headers=recruiter_headers,
    ).json()
    token = candidates["candidates"][0]["token"]
    assert client.post(f"/interview/start?token={token}").status_code == 200
    return {
        "token": token,
        "interview_id": interview["id"],
        "candidate_id": candidates["candidates"][0]["id"],
        "problem_id": problem_id,
        "recruiter_headers": recruiter_headers,
    }


def test_agent_endpoints_reject_missing_or_wrong_secret(client, db_session, agent_secret):
    ctx = _started_candidate(client, db_session)
    assert client.post("/interview-agent/context", json={"token": ctx["token"]}).status_code == 401
    wrong = client.post("/interview-agent/context", json={"token": ctx["token"]}, headers={"X-Agent-Secret": "nope"})
    assert wrong.status_code == 401


def test_agent_endpoints_disabled_without_configured_secret(client, db_session, monkeypatch):
    monkeypatch.setattr(settings, "INTERVIEW_AGENT_SECRET", "")
    resp = client.post("/interview-agent/context", json={"token": "x"}, headers={"X-Agent-Secret": ""})
    assert resp.status_code == 503


def test_agent_context_for_ai_interview(client, db_session, agent_secret):
    ctx = _started_candidate(client, db_session)
    client.post(
        "/interview-agent/transcript",
        json={"token": ctx["token"], "role": "candidate", "text": "Hi, I am Sam."},
        headers=agent_secret,
    )

    resp = client.post("/interview-agent/context", json={"token": ctx["token"]}, headers=agent_secret)
    assert resp.status_code == 200
    body = resp.json()
    assert body["mode"] == "ai"
    assert body["role"] == "Backend developer"
    assert body["topics"] == ["REST APIs", "SQL"]
    assert body["questions"] == ["Tell me about a bug you fixed."]
    assert body["instructions"] == "Focus on trade-offs."
    assert body["languages"] == ["en", "fr"]
    assert body["problems"] == []
    assert body["candidate_turns"] == 1
    assert body["transcript"] == []
    assert body["expires_at"] is not None

    full = client.post(
        "/interview-agent/context", json={"token": ctx["token"], "include_transcript": True}, headers=agent_secret
    ).json()
    assert full["transcript"] == [{"role": "candidate", "text": "Hi, I am Sam."}]


def test_ai_interview_validation(client, db_session):
    recruiter_headers = _create_recruiter(client, db_session)
    no_topics = client.post("/interviews/", json=_ai_payload(topics=[" "], questions=[]), headers=recruiter_headers)
    assert no_topics.status_code == 400
    only_questions = client.post("/interviews/", json=_ai_payload(topics=[], questions=["Why us?"]), headers=recruiter_headers)
    assert only_questions.status_code == 200
    coding_without_problems = client.post("/interviews/", json={**_ai_payload(), "settings": {}}, headers=recruiter_headers)
    assert coding_without_problems.status_code == 400


def test_ai_interview_ignores_problems(client, db_session):
    recruiter_headers = _create_recruiter(client, db_session)
    admin_headers = _create_admin(client, db_session)
    problem_id = _create_problem(client, admin_headers, suffix="ignored")
    resp = client.post(
        "/interviews/", json=_ai_payload(problems=[{"problem_id": problem_id, "order": 0}]), headers=recruiter_headers
    )
    assert resp.status_code == 200
    assert resp.json()["problems"] == []
    assert resp.json()["settings"]["mode"] == "ai"


def test_agent_evaluation_saved_after_submit(client, db_session, agent_secret):
    ctx = _started_candidate(client, db_session)
    client.post("/interview/submit", json={"token": ctx["token"]})
    evaluation = {
        "token": ctx["token"],
        "summary": "Solid on APIs, weaker on SQL indexing.",
        "strengths": ["Clear REST design"],
        "weaknesses": ["Unsure about indexes"],
        "topics": [{"topic": "REST APIs", "score": 4, "comment": "Good"}, {"topic": "SQL", "score": 2}],
        "overall_score": 3,
    }
    resp = client.post("/interview-agent/evaluation", json=evaluation, headers=agent_secret)
    assert resp.status_code == 200, resp.text

    bad = client.post("/interview-agent/evaluation", json={**evaluation, "overall_score": 9}, headers=agent_secret)
    assert bad.status_code == 422

    review = client.get(
        f"/interviews/{ctx['interview_id']}/candidates/{ctx['candidate_id']}", headers=ctx["recruiter_headers"]
    ).json()
    assert review["ai_evaluation"]["overall_score"] == 3
    assert review["ai_evaluation"]["topics"][1]["comment"] == ""
    assert review["ai_evaluated_at"] is not None


def test_agent_context_requires_ai_interview(client, db_session, agent_secret):
    ctx = _started_candidate(client, db_session, ai_mode=False)
    resp = client.post("/interview-agent/context", json={"token": ctx["token"]}, headers=agent_secret)
    assert resp.status_code == 403


def test_agent_transcript_saved_and_visible_to_recruiter(client, db_session, agent_secret):
    ctx = _started_candidate(client, db_session)
    for role, text in (("interviewer", "Walk me through your approach."), ("candidate", "I use a hash map.")):
        resp = client.post(
            "/interview-agent/transcript",
            json={"token": ctx["token"], "role": role, "text": text, "language": "en"},
            headers=agent_secret,
        )
        assert resp.status_code == 200

    bad_role = client.post(
        "/interview-agent/transcript",
        json={"token": ctx["token"], "role": "admin", "text": "hi"},
        headers=agent_secret,
    )
    assert bad_role.status_code == 400

    transcript = client.get(
        f"/interviews/{ctx['interview_id']}/candidates/{ctx['candidate_id']}/transcript",
        headers=ctx["recruiter_headers"],
    )
    assert transcript.status_code == 200
    assert [turn["role"] for turn in transcript.json()] == ["interviewer", "candidate"]
    assert transcript.json()[1]["text"] == "I use a hash map."


def test_agent_rejects_submitted_candidate(client, db_session, agent_secret):
    ctx = _started_candidate(client, db_session)
    client.post("/interview/submit", json={"token": ctx["token"]})
    resp = client.post("/interview-agent/context", json={"token": ctx["token"]}, headers=agent_secret)
    assert resp.status_code == 409
