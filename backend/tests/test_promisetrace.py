import os
import tempfile
import pytest
from fastapi.testclient import TestClient

from backend import database
from backend.main import app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    test_db = str(tmp_path / "test_promisetrace.db")
    monkeypatch.setattr(database, "DB_PATH", test_db)
    with TestClient(app) as c:
        yield c


def test_health_and_demo_seed(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    workspaces = client.get("/api/workspaces").json()
    assert any(w["name"] == "PromiseTrace Demo Workspace" and w["is_demo"] for w in workspaces)


def test_multilingual_analysis_drift_and_review_flow(client):
    ws = client.post("/api/workspaces", json={"name": "CI Test Workspace", "description": "Pytest"}).json()
    proj = client.post(
        "/api/projects",
        json={"workspace_id": ws["id"], "name": "NLP Core", "code": "NLP-1"},
    ).json()

    payload = {
        "workspace_id": ws["id"],
        "project_id": proj["id"],
        "title": "Multilingual Hinglish & Hindi Thread",
        "messages": [
            {"speaker": "Priya", "original_text": "I'll finish the homepage by Friday."},
            {"speaker": "Priya", "original_text": "Actually, I need until Monday."},
            {"speaker": "Rohan", "original_text": "Frontend mera hai, Thursday tak ready kar dunga."},
            {"speaker": "Rohan", "original_text": "Main shayad next week kar paunga QA."},
            {"speaker": "Neha", "original_text": "I will build the legacy XML importer script by Wednesday."},
            {"speaker": "Arjun", "original_text": "Ye task cancel kar dete hain."},
        ],
    }
    res = client.post("/api/analyze", json=payload)
    assert res.status_code == 200
    data = res.json()

    assert len(data["message_analyses"]) == 6
    assert any(e["event_type"] == "deadline_modified" for e in data["events"])
    assert any(e["event_type"] == "cancelled" for e in data["events"])
    assert len(data["review_items"]) >= 1

    # Preserve original verbatim text
    assert data["message_analyses"][2]["original_text"] == "Frontend mera hai, Thursday tak ready kar dunga."
    assert data["message_analyses"][2]["detected_language"] == "hinglish"

    # Approve a human review item
    rev_id = data["review_items"][0]["id"]
    rev_res = client.post(
        "/api/reviews",
        json={"review_item_id": rev_id, "decision": "approved", "reviewer_notes": "Confirmed in pytest"},
    )
    assert rev_res.status_code == 200
    assert rev_res.json()["status"] == "approved"

    # Commitment ledger & detail history
    ledger = client.get(f"/api/commitments?workspace_id={ws['id']}").json()
    assert len(ledger) >= 3
    detail = client.get(f"/api/commitments/{ledger[0]['id']}").json()
    assert len(detail["events"]) >= 1


def test_model_evaluation_and_feedback(client):
    eval_res = client.post(
        "/api/evaluate",
        json={"workspace_id": "ws-demo-001", "config_key": "proposed"},
    )
    assert eval_res.status_code == 200
    metrics = eval_res.json()
    assert 0.0 <= metrics["macro_f1"] <= 1.0
    assert metrics["confusion_matrix"] is not None

    fb_res = client.post(
        "/api/feedback",
        json={
            "workspace_id": "ws-demo-001",
            "author_name": "CI Runner",
            "category": "nlp_accuracy",
            "title": "Test feedback persistence",
            "description": "Verifying feedback API works end-to-end.",
            "route_path": "/analyze",
        },
    )
    assert fb_res.status_code == 200
    fb_id = fb_res.json()["id"]

    fb_list = client.get("/api/feedback?workspace_id=ws-demo-001").json()
    assert any(item["id"] == fb_id for item in fb_list)
