import pytest

from config import settings
from tests.test_interview import _create_admin, _create_problem, _create_recruiter

AGENT_SECRET = "test-agent-secret"


@pytest.fixture
def agent_secret(monkeypatch):
    monkeypatch.setattr(settings, "INTERVIEW_AGENT_SECRET", AGENT_SECRET)
    return {"X-Agent-Secret": AGENT_SECRET}


def _started_candidate(client, db_session, ai_enabled=True):
    recruiter_headers = _create_recruiter(client, db_session)
    admin_headers = _create_admin(client, db_session)
    problem_id = _create_problem(client, admin_headers, suffix="agent")
    payload = {
        "title": "AI Screening",
        "description": "Voice interview",
        "difficulty": "Medium",
        "duration_minutes": 45,
        "settings": {
            "ai_interviewer": {
                "enabled": ai_enabled,
                "instructions": "Focus on complexity.",
                "languages": ["en", "fr", "xx"],
            }
        },
        "status": "active",
        "problems": [{"problem_id": problem_id, "order": 0}],
    }
    interview = client.post("/interviews/", json=payload, headers=recruiter_headers).json()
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


def test_agent_context_includes_problems_and_latest_code(client, db_session, agent_secret):
    ctx = _started_candidate(client, db_session)
    client.post(
        "/interview/save",
        json={"token": ctx["token"], "problem_id": ctx["problem_id"], "language": "python", "code": "print(42)"},
    )

    resp = client.post("/interview-agent/context", json={"token": ctx["token"]}, headers=agent_secret)
    assert resp.status_code == 200
    body = resp.json()
    assert body["instructions"] == "Focus on complexity."
    assert body["languages"] == ["en", "fr"]
    assert body["problems"][0]["code"] == "print(42)"
    assert body["problems"][0]["code_language"] == "python"
    assert body["expires_at"] is not None


def test_agent_context_requires_ai_enabled(client, db_session, agent_secret):
    ctx = _started_candidate(client, db_session, ai_enabled=False)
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
