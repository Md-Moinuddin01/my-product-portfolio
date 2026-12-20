"""
PromiseTrace AI — FastAPI NLP & Persistence Service
Provides modular commitment extraction, drift detection, review, analytics, and evaluation endpoints.
"""

from __future__ import annotations

import json
import os
import uuid
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend.database import get_conn, init_db, utc_now
from backend.nlp_engine import nlp_engine


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="PromiseTrace AI NLP Service",
    version="1.0.0",
    description="Multilingual commitment tracking, drift detection, and human-in-the-loop NLP service.",
    lifespan=lifespan,
)

allowed_origins_env = os.environ.get("CORS_ORIGINS", "")
allowed_origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=None if allowed_origins else r"^https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class MessageIn(BaseModel):
    speaker: str = "Speaker"
    original_text: str
    message_timestamp: Optional[str] = None


class AnalyzeRequest(BaseModel):
    workspace_id: str = "ws-demo-001"
    project_id: Optional[str] = None
    conversation_id: Optional[str] = None
    title: Optional[str] = None
    source_type: str = "manual"
    language_hint: str = "auto"
    persist: bool = True
    is_demo_mode: bool = False
    messages: List[MessageIn]


class MatchRequest(BaseModel):
    workspace_id: str = "ws-demo-001"
    speaker: str = "Speaker"
    text: str


class ResolveRequest(BaseModel):
    commitment_id: str
    action: str = Field(..., description="complete | cancel | expire | reactivate | reassign | update_deadline")
    new_owner: Optional[str] = None
    new_deadline: Optional[str] = None
    evidence_text: str = "Manual resolution by reviewer"
    speaker: str = "Reviewer"


class ReviewActionRequest(BaseModel):
    review_item_id: str
    decision: str = Field(..., description="approved | rejected | edited | merged | split | resolved")
    edited_task: Optional[str] = None
    edited_owner: Optional[str] = None
    edited_deadline: Optional[str] = None
    linked_commitment_id: Optional[str] = None
    reviewer_notes: Optional[str] = None


class EvaluateRequest(BaseModel):
    workspace_id: str = "ws-demo-001"
    experiment_id: Optional[str] = None
    config_key: str = "proposed"
    name: Optional[str] = None


class WorkspaceCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    owner_id: str = "user-demo-lead"


class ProjectCreate(BaseModel):
    workspace_id: str
    name: str
    code: str
    description: Optional[str] = ""


class CommitmentCreate(BaseModel):
    workspace_id: str = "ws-demo-001"
    project_id: Optional[str] = None
    task: str
    owner: str
    deadline: Optional[str] = "Unspecified"
    status: str = "active"
    confidence: float = 1.0
    original_language: str = "en"
    supporting_quote: Optional[str] = "Manually created commitment"


class CommitmentUpdate(BaseModel):
    task: Optional[str] = None
    owner: Optional[str] = None
    deadline: Optional[str] = None
    status: Optional[str] = None
    is_archived: Optional[bool] = None
    explanation: Optional[str] = "Updated via Commitment Ledger"


class FeedbackCreate(BaseModel):
    workspace_id: Optional[str] = "ws-demo-001"
    author_name: str = "User"
    author_email: Optional[str] = None
    category: str = "general"
    title: str
    description: str
    route_path: Optional[str] = None
    github_issue_url: Optional[str] = None


def _row_to_dict(row: Any) -> Dict[str, Any]:
    return dict(row) if row is not None else {}


@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {"status": "ok", "service": "PromiseTrace AI NLP Engine", "version": "1.0.0"}


@app.get("/api/workspaces")
def list_workspaces() -> List[Dict[str, Any]]:
    conn = get_conn()
    rows = conn.execute("SELECT * FROM workspaces ORDER BY is_demo DESC, created_at DESC").fetchall()
    result = []
    for r in rows:
        ws = dict(r)
        ws["is_demo"] = bool(ws["is_demo"])
        ws["members"] = [dict(m) for m in conn.execute("SELECT * FROM workspace_members WHERE workspace_id = ?", (ws["id"],)).fetchall()]
        ws["projects"] = [dict(p) for p in conn.execute("SELECT * FROM projects WHERE workspace_id = ? ORDER BY created_at DESC", (ws["id"],)).fetchall()]
        result.append(ws)
    conn.close()
    return result


@app.post("/api/workspaces")
def create_workspace(payload: WorkspaceCreate) -> Dict[str, Any]:
    conn = get_conn()
    ws_id = str(uuid.uuid4())
    slug = f"{payload.name.lower().replace(' ', '-')}-{ws_id[:6]}"
    now = utc_now()
    conn.execute(
        "INSERT INTO workspaces (id, name, slug, description, is_demo, owner_id, created_at) VALUES (?, ?, ?, ?, 0, ?, ?)",
        (ws_id, payload.name, slug, payload.description or "", payload.owner_id, now),
    )
    conn.execute(
        "INSERT INTO workspace_members (id, workspace_id, user_id, email, full_name, role, joined_at) VALUES (?, ?, ?, ?, ?, 'owner', ?)",
        (str(uuid.uuid4()), ws_id, payload.owner_id, "owner@promisetrace.ai", "Workspace Owner", now),
    )
    conn.commit()
    ws = dict(conn.execute("SELECT * FROM workspaces WHERE id = ?", (ws_id,)).fetchone())
    conn.close()
    ws["is_demo"] = False
    ws["members"] = []
    ws["projects"] = []
    return ws


@app.post("/api/projects")
def create_project(payload: ProjectCreate) -> Dict[str, Any]:
    conn = get_conn()
    pid = str(uuid.uuid4())
    now = utc_now()
    conn.execute(
        "INSERT INTO projects (id, workspace_id, name, code, description, status, created_at) VALUES (?, ?, ?, ?, ?, 'active', ?)",
        (pid, payload.workspace_id, payload.name, payload.code.upper(), payload.description or "", now),
    )
    conn.commit()
    proj = dict(conn.execute("SELECT * FROM projects WHERE id = ?", (pid,)).fetchone())
    conn.close()
    return proj


@app.get("/api/conversations")
def list_conversations(workspace_id: str = Query("ws-demo-001")) -> List[Dict[str, Any]]:
    conn = get_conn()
    rows = conn.execute(
        """SELECT c.*, p.name AS project_name
           FROM conversations c
           LEFT JOIN projects p ON p.id = c.project_id
           WHERE c.workspace_id = ?
           ORDER BY c.created_at DESC""",
        (workspace_id,),
    ).fetchall()
    res = []
    for r in rows:
        item = dict(r)
        item["participants"] = json.loads(item["participants"] or "[]")
        item["is_synthetic"] = bool(item["is_synthetic"])
        res.append(item)
    conn.close()
    return res


@app.delete("/api/conversations/{conversation_id}")
def delete_conversation(conversation_id: str) -> Dict[str, Any]:
    conn = get_conn()
    cur = conn.execute("DELETE FROM conversations WHERE id = ?", (conversation_id,))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"deleted": True, "id": conversation_id}


@app.post("/api/analyze")
def analyze_conversation(payload: AnalyzeRequest) -> Dict[str, Any]:
    if not payload.messages:
        raise HTTPException(status_code=400, detail="At least one message is required")

    conn = get_conn()
    proj_name = None
    if payload.project_id:
        p = conn.execute("SELECT name FROM projects WHERE id = ?", (payload.project_id,)).fetchone()
        if p:
            proj_name = p["name"]

    # Fetch existing workspace commitments so cross-conversation references can be matched if needed
    existing_rows = conn.execute(
        "SELECT * FROM commitments WHERE workspace_id = ? AND is_archived = 0",
        (payload.workspace_id,),
    ).fetchall()
    existing_commitments = []
    for r in existing_rows:
        d = dict(r)
        d["deliverables"] = json.loads(d["deliverables"] or "[]")
        existing_commitments.append(d)

    msg_dicts = [
        {
            "id": str(uuid.uuid4()),
            "speaker": m.speaker,
            "original_text": m.original_text,
            "message_timestamp": m.message_timestamp or utc_now(),
        }
        for m in payload.messages
    ]

    analysis = nlp_engine.analyze_conversation(
        msg_dicts,
        existing_commitments=existing_commitments if payload.conversation_id else [],
        project_name=proj_name,
        language_hint=payload.language_hint,
        is_demo_mode=payload.is_demo_mode,
    )

    now = utc_now()
    conv_id = payload.conversation_id or str(uuid.uuid4())

    if payload.persist:
        participants = sorted(list({m.speaker.strip() or "Unknown" for m in payload.messages}))
        langs = {m["detected_language"] for m in analysis["message_analyses"]}
        conv_lang = list(langs)[0] if len(langs) == 1 else "mixed"
        title = payload.title or f"Conversation ({len(payload.messages)} msgs)"
        status = "needs_review" if analysis["review_items"] else "analyzed"

        existing_conv = conn.execute("SELECT id FROM conversations WHERE id = ?", (conv_id,)).fetchone()
        if existing_conv:
            conn.execute("DELETE FROM messages WHERE conversation_id = ?", (conv_id,))
            conn.execute(
                """UPDATE conversations
                   SET project_id = ?, original_language = ?, participants = ?, message_count = ?, analysis_status = ?, commitments_detected = ?
                   WHERE id = ?""",
                (payload.project_id, conv_lang, json.dumps(participants), len(payload.messages), status, len(analysis["created_commitments"]), conv_id),
            )
        else:
            conn.execute(
                """INSERT INTO conversations (id, workspace_id, project_id, title, source_type, original_language, participants, message_count, analysis_status, commitments_detected, is_synthetic, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)""",
                (conv_id, payload.workspace_id, payload.project_id, title, payload.source_type, conv_lang, json.dumps(participants), len(payload.messages), status, len(analysis["created_commitments"]), now),
            )

        for m_res in analysis["message_analyses"]:
            conn.execute(
                """INSERT INTO messages (id, conversation_id, sequence_index, speaker, original_text, normalized_text, detected_language, message_timestamp, speech_act, classification_confidence, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    m_res["message_id"],
                    conv_id,
                    m_res["sequence_index"],
                    m_res["speaker"],
                    m_res["original_text"],
                    m_res["normalized_text"],
                    m_res["detected_language"],
                    m_res["message_timestamp"] or now,
                    m_res["speech_act"],
                    m_res["classification_confidence"],
                    now,
                ),
            )
            for ent in m_res["entities"]:
                conn.execute(
                    """INSERT INTO extracted_entities (id, message_id, conversation_id, entity_type, entity_value, normalized_value, confidence, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                    (str(uuid.uuid4()), m_res["message_id"], conv_id, ent["entity_type"], ent["entity_value"], ent["normalized_value"], ent["confidence"], now),
                )
            conn.execute(
                """INSERT INTO predictions (id, conversation_id, message_id, model_name, speech_act, classification_confidence, matched_commitment_id, similarity_score, matching_evidence, candidate_matches, change_type, uncertainty_explanation, is_demo_mode, created_at)
                   VALUES (?, ?, ?, 'proposed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    str(uuid.uuid4()),
                    conv_id,
                    m_res["message_id"],
                    m_res["speech_act"],
                    m_res["classification_confidence"],
                    m_res["matching"]["matched_commitment_id"],
                    m_res["matching"]["similarity_score"],
                    m_res["matching"]["matching_evidence"],
                    json.dumps(m_res["matching"]["candidate_matches"]),
                    m_res["change_type"],
                    m_res["uncertainty_explanation"],
                    1 if payload.is_demo_mode else 0,
                    now,
                ),
            )

        for c in analysis["created_commitments"]:
            conn.execute(
                """INSERT INTO commitments (id, commitment_code, workspace_id, project_id, conversation_id, task, deliverables, owner, deadline, status, confidence, similarity_score, original_language, supporting_message_id, supporting_quote, ambiguity_note, is_archived, created_at, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)""",
                (
                    c["id"],
                    c["commitment_code"],
                    payload.workspace_id,
                    payload.project_id,
                    conv_id,
                    c["task"],
                    json.dumps(c["deliverables"]),
                    c["owner"],
                    c["deadline"],
                    c["status"],
                    c["confidence"],
                    c.get("similarity_score"),
                    c["original_language"],
                    c["supporting_message_id"],
                    c["supporting_quote"],
                    c.get("ambiguity_note"),
                    now,
                    now,
                ),
            )

        # Update any existing commitments modified during analysis
        for c in analysis["commitments"]:
            conn.execute(
                """UPDATE commitments SET owner = ?, deadline = ?, deliverables = ?, status = ?, updated_at = ? WHERE id = ?""",
                (c["owner"], c["deadline"], json.dumps(c["deliverables"]), c["status"], now, c["id"]),
            )

        for ev in analysis["events"]:
            conn.execute(
                """INSERT INTO commitment_events (id, commitment_id, conversation_id, message_id, event_type, previous_state, new_state, evidence_text, speaker, confidence, similarity_score, explanation, actor_type, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'nlp_engine', ?)""",
                (
                    ev["id"],
                    ev["commitment_id"],
                    conv_id,
                    ev["message_id"],
                    ev["event_type"],
                    json.dumps(ev["previous_state"]) if ev["previous_state"] else None,
                    json.dumps(ev["new_state"]) if ev["new_state"] else None,
                    ev["evidence_text"],
                    ev["speaker"],
                    ev["confidence"],
                    ev["similarity_score"],
                    ev["explanation"],
                    now,
                ),
            )

        for rv in analysis["review_items"]:
            conn.execute(
                """INSERT INTO review_items (id, workspace_id, conversation_id, message_id, commitment_id, reason_category, summary, original_text, normalized_text, proposed_action, candidate_commitments, confidence, status, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)""",
                (
                    rv["id"],
                    payload.workspace_id,
                    conv_id,
                    rv["message_id"],
                    rv["commitment_id"],
                    rv["reason_category"],
                    rv["summary"],
                    rv["original_text"],
                    rv["normalized_text"],
                    json.dumps({"explanation": rv["uncertainty_explanation"]}),
                    json.dumps(rv["candidate_commitments"]),
                    rv["confidence"],
                    now,
                ),
            )

        if analysis["created_commitments"] or analysis["events"]:
            conn.execute(
                "INSERT INTO notifications (id, workspace_id, category, title, body, link_path, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)",
                (
                    str(uuid.uuid4()),
                    payload.workspace_id,
                    "commitment_created",
                    f"Analyzed {title}",
                    f"Detected {len(analysis['created_commitments'])} new commitments and {len(analysis['events'])} state events.",
                    "/commitments",
                    now,
                ),
            )
        conn.commit()

    conn.close()
    analysis["conversation_id"] = conv_id
    return analysis


@app.get("/api/conversations/{conversation_id}/analysis")
def get_conversation_analysis(conversation_id: str) -> Dict[str, Any]:
    conn = get_conn()
    conv = conn.execute(
        "SELECT c.*, p.name AS project_name FROM conversations c LEFT JOIN projects p ON p.id = c.project_id WHERE c.id = ?",
        (conversation_id,),
    ).fetchone()
    if not conv:
        conn.close()
        raise HTTPException(status_code=404, detail="Conversation not found")

    msgs = conn.execute("SELECT * FROM messages WHERE conversation_id = ? ORDER BY sequence_index ASC", (conversation_id,)).fetchall()
    preds = {p["message_id"]: dict(p) for p in conn.execute("SELECT * FROM predictions WHERE conversation_id = ?", (conversation_id,)).fetchall()}
    ents_rows = conn.execute("SELECT * FROM extracted_entities WHERE conversation_id = ?", (conversation_id,)).fetchall()
    ents_by_msg: Dict[str, List[Dict[str, Any]]] = {}
    for er in ents_rows:
        ents_by_msg.setdefault(er["message_id"], []).append(dict(er))

    message_analyses = []
    for m in msgs:
        md = dict(m)
        pred = preds.get(md["id"], {})
        message_analyses.append({
            "message_id": md["id"],
            "sequence_index": md["sequence_index"],
            "speaker": md["speaker"],
            "message_timestamp": md["message_timestamp"],
            "original_text": md["original_text"],
            "normalized_text": md["normalized_text"],
            "detected_language": md["detected_language"],
            "speech_act": md["speech_act"],
            "classification_confidence": md["classification_confidence"],
            "entities": ents_by_msg.get(md["id"], []),
            "matching": {
                "matched_commitment_id": pred.get("matched_commitment_id"),
                "similarity_score": pred.get("similarity_score", 0.0),
                "matching_evidence": pred.get("matching_evidence", ""),
                "candidate_matches": json.loads(pred.get("candidate_matches", "[]") or "[]"),
            },
            "change_type": pred.get("change_type", "No commitment change"),
            "uncertainty_explanation": pred.get("uncertainty_explanation"),
        })

    commits = [dict(c) for c in conn.execute("SELECT * FROM commitments WHERE conversation_id = ?", (conversation_id,)).fetchall()]
    for c in commits:
        c["deliverables"] = json.loads(c["deliverables"] or "[]")
    events = [dict(e) for e in conn.execute("SELECT * FROM commitment_events WHERE conversation_id = ? ORDER BY created_at ASC", (conversation_id,)).fetchall()]
    for e in events:
        e["previous_state"] = json.loads(e["previous_state"]) if e["previous_state"] else None
        e["new_state"] = json.loads(e["new_state"]) if e["new_state"] else None

    conv_dict = dict(conv)
    conv_dict["participants"] = json.loads(conv_dict["participants"] or "[]")
    conv_dict["is_synthetic"] = bool(conv_dict["is_synthetic"])
    conn.close()
    return {
        "conversation": conv_dict,
        "message_analyses": message_analyses,
        "commitments": commits,
        "events": events,
    }


@app.post("/api/commitments/match")
def match_commitment(payload: MatchRequest) -> Dict[str, Any]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM commitments WHERE workspace_id = ? AND is_archived = 0",
        (payload.workspace_id,),
    ).fetchall()
    existing = []
    for r in rows:
        d = dict(r)
        d["deliverables"] = json.loads(d["deliverables"] or "[]")
        existing.append(d)
    conn.close()

    from backend.nlp_engine import normalize_multilingual_text

    norm = normalize_multilingual_text(payload.text)
    entities = nlp_engine.extract_entities(payload.text, norm, payload.speaker)
    matched, score, evidence, candidates = nlp_engine.match_commitment(norm, payload.speaker, entities, existing)
    return {
        "matched_commitment": matched,
        "similarity_score": score,
        "matching_evidence": evidence,
        "candidate_matches": candidates,
        "note": "Similarity score reflects lexical/entity overlap, not probability of correctness.",
    }


@app.post("/api/commitments/resolve")
def resolve_commitment(payload: ResolveRequest) -> Dict[str, Any]:
    conn = get_conn()
    row = conn.execute("SELECT * FROM commitments WHERE id = ?", (payload.commitment_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Commitment not found")
    c = dict(row)
    now = utc_now()
    prev = {"owner": c["owner"], "deadline": c["deadline"], "status": c["status"]}

    new_status = c["status"]
    new_owner = c["owner"]
    new_deadline = c["deadline"]
    ev_type = "human_edited"

    if payload.action == "complete":
        new_status = "completed"
        ev_type = "completed"
    elif payload.action == "cancel":
        new_status = "cancelled"
        ev_type = "cancelled"
    elif payload.action == "expire":
        new_status = "expired"
        ev_type = "expired"
    elif payload.action == "reactivate":
        new_status = "active"
        ev_type = "accepted"
    elif payload.action == "reassign" and payload.new_owner:
        new_owner = payload.new_owner
        new_status = "modified"
        ev_type = "owner_reassigned"
    elif payload.action == "update_deadline" and payload.new_deadline:
        new_deadline = payload.new_deadline
        new_status = "modified"
        ev_type = "deadline_modified"

    conn.execute(
        "UPDATE commitments SET owner = ?, deadline = ?, status = ?, updated_at = ? WHERE id = ?",
        (new_owner, new_deadline, new_status, now, payload.commitment_id),
    )
    ev_id = str(uuid.uuid4())
    conn.execute(
        """INSERT INTO commitment_events (id, commitment_id, conversation_id, event_type, previous_state, new_state, evidence_text, speaker, confidence, explanation, actor_type, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1.0, ?, 'human_reviewer', ?)""",
        (
            ev_id,
            payload.commitment_id,
            c["conversation_id"],
            ev_type,
            json.dumps(prev),
            json.dumps({"owner": new_owner, "deadline": new_deadline, "status": new_status}),
            payload.evidence_text,
            payload.speaker,
            f"Resolved via action '{payload.action}'.",
            now,
        ),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM commitments WHERE id = ?", (payload.commitment_id,)).fetchone())
    updated["deliverables"] = json.loads(updated["deliverables"] or "[]")
    conn.close()
    return updated


@app.get("/api/commitments")
def list_commitments(
    workspace_id: str = Query("ws-demo-001"),
    status: Optional[str] = None,
    owner: Optional[str] = None,
    project_id: Optional[str] = None,
    language: Optional[str] = None,
    include_archived: bool = False,
) -> List[Dict[str, Any]]:
    conn = get_conn()
    query = """
        SELECT cm.*, p.name AS project_name, p.code AS project_code, cv.title AS conversation_title
        FROM commitments cm
        LEFT JOIN projects p ON p.id = cm.project_id
        LEFT JOIN conversations cv ON cv.id = cm.conversation_id
        WHERE cm.workspace_id = ?
    """
    params: List[Any] = [workspace_id]
    if not include_archived:
        query += " AND cm.is_archived = 0"
    if status and status != "all":
        query += " AND cm.status = ?"
        params.append(status)
    if owner and owner != "all":
        query += " AND LOWER(cm.owner) = LOWER(?)"
        params.append(owner)
    if project_id and project_id != "all":
        query += " AND cm.project_id = ?"
        params.append(project_id)
    if language and language != "all":
        query += " AND cm.original_language = ?"
        params.append(language)

    query += " ORDER BY cm.updated_at DESC"
    rows = conn.execute(query, tuple(params)).fetchall()
    result = []
    for r in rows:
        d = dict(r)
        d["deliverables"] = json.loads(d["deliverables"] or "[]")
        d["is_archived"] = bool(d["is_archived"])
        result.append(d)
    conn.close()
    return result


@app.post("/api/commitments")
def create_commitment(payload: CommitmentCreate) -> Dict[str, Any]:
    conn = get_conn()
    cid = str(uuid.uuid4())
    now = utc_now()
    count = conn.execute("SELECT COUNT(*) AS n FROM commitments WHERE workspace_id = ?", (payload.workspace_id,)).fetchone()["n"]
    code = f"CMT-{101 + count}"
    conn.execute(
        """INSERT INTO commitments (id, commitment_code, workspace_id, project_id, task, deliverables, owner, deadline, status, confidence, original_language, supporting_quote, is_archived, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)""",
        (
            cid,
            code,
            payload.workspace_id,
            payload.project_id,
            payload.task,
            json.dumps([payload.task]),
            payload.owner,
            payload.deadline or "Unspecified",
            payload.status,
            payload.confidence,
            payload.original_language,
            payload.supporting_quote or payload.task,
            now,
            now,
        ),
    )
    conn.execute(
        """INSERT INTO commitment_events (id, commitment_id, event_type, new_state, evidence_text, speaker, confidence, explanation, actor_type, created_at)
           VALUES (?, ?, 'created', ?, ?, ?, 1.0, 'Created manually in Commitment Ledger.', 'human_reviewer', ?)""",
        (str(uuid.uuid4()), cid, json.dumps({"owner": payload.owner, "deadline": payload.deadline, "status": payload.status}), payload.supporting_quote or payload.task, payload.owner, now),
    )
    conn.commit()
    created = dict(conn.execute("SELECT * FROM commitments WHERE id = ?", (cid,)).fetchone())
    created["deliverables"] = json.loads(created["deliverables"] or "[]")
    conn.close()
    return created


@app.get("/api/commitments/{commitment_id}")
def get_commitment_detail(commitment_id: str) -> Dict[str, Any]:
    conn = get_conn()
    row = conn.execute(
        """SELECT cm.*, p.name AS project_name, p.code AS project_code, cv.title AS conversation_title
           FROM commitments cm
           LEFT JOIN projects p ON p.id = cm.project_id
           LEFT JOIN conversations cv ON cv.id = cm.conversation_id
           WHERE cm.id = ?""",
        (commitment_id,),
    ).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Commitment not found")

    c = dict(row)
    c["deliverables"] = json.loads(c["deliverables"] or "[]")
    c["is_archived"] = bool(c["is_archived"])

    events = [
        dict(e)
        for e in conn.execute(
            "SELECT * FROM commitment_events WHERE commitment_id = ? ORDER BY created_at ASC",
            (commitment_id,),
        ).fetchall()
    ]
    for e in events:
        e["previous_state"] = json.loads(e["previous_state"]) if e["previous_state"] else None
        e["new_state"] = json.loads(e["new_state"]) if e["new_state"] else None

    reviews = [
        dict(rv)
        for rv in conn.execute(
            "SELECT * FROM review_items WHERE commitment_id = ? ORDER BY created_at DESC",
            (commitment_id,),
        ).fetchall()
    ]
    messages = []
    if c.get("conversation_id"):
        messages = [
            dict(m)
            for m in conn.execute(
                "SELECT * FROM messages WHERE conversation_id = ? ORDER BY sequence_index ASC",
                (c["conversation_id"],),
            ).fetchall()
        ]
    conn.close()
    return {"commitment": c, "events": events, "reviews": reviews, "conversation_messages": messages}


@app.patch("/api/commitments/{commitment_id}")
def update_commitment(commitment_id: str, payload: CommitmentUpdate) -> Dict[str, Any]:
    conn = get_conn()
    row = conn.execute("SELECT * FROM commitments WHERE id = ?", (commitment_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Commitment not found")
    c = dict(row)
    now = utc_now()
    prev = {"task": c["task"], "owner": c["owner"], "deadline": c["deadline"], "status": c["status"]}

    new_task = payload.task if payload.task is not None else c["task"]
    new_owner = payload.owner if payload.owner is not None else c["owner"]
    new_deadline = payload.deadline if payload.deadline is not None else c["deadline"]
    new_status = payload.status if payload.status is not None else c["status"]
    new_arch = int(payload.is_archived) if payload.is_archived is not None else c["is_archived"]

    conn.execute(
        "UPDATE commitments SET task = ?, owner = ?, deadline = ?, status = ?, is_archived = ?, updated_at = ? WHERE id = ?",
        (new_task, new_owner, new_deadline, new_status, new_arch, now, commitment_id),
    )
    conn.execute(
        """INSERT INTO commitment_events (id, commitment_id, conversation_id, event_type, previous_state, new_state, evidence_text, speaker, confidence, explanation, actor_type, created_at)
           VALUES (?, ?, ?, 'human_edited', ?, ?, ?, 'Reviewer', 1.0, ?, 'human_reviewer', ?)""",
        (
            str(uuid.uuid4()),
            commitment_id,
            c["conversation_id"],
            json.dumps(prev),
            json.dumps({"task": new_task, "owner": new_owner, "deadline": new_deadline, "status": new_status}),
            payload.explanation or "Edited by user",
            payload.explanation or "Edited via Commitment Ledger",
            now,
        ),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM commitments WHERE id = ?", (commitment_id,)).fetchone())
    updated["deliverables"] = json.loads(updated["deliverables"] or "[]")
    conn.close()
    return updated


@app.delete("/api/commitments/{commitment_id}")
def delete_commitment(commitment_id: str) -> Dict[str, Any]:
    conn = get_conn()
    cur = conn.execute("DELETE FROM commitments WHERE id = ?", (commitment_id,))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Commitment not found")
    return {"deleted": True, "id": commitment_id}


@app.get("/api/reviews")
def list_reviews(workspace_id: str = Query("ws-demo-001"), status: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = get_conn()
    query = """
        SELECT rv.*, cv.title AS conversation_title
        FROM review_items rv
        LEFT JOIN conversations cv ON cv.id = rv.conversation_id
        WHERE rv.workspace_id = ?
    """
    params: List[Any] = [workspace_id]
    if status and status != "all":
        query += " AND rv.status = ?"
        params.append(status)
    query += " ORDER BY rv.created_at DESC"
    rows = conn.execute(query, tuple(params)).fetchall()
    out = []
    for r in rows:
        d = dict(r)
        d["proposed_action"] = json.loads(d["proposed_action"] or "{}")
        d["candidate_commitments"] = json.loads(d["candidate_commitments"] or "[]")
        out.append(d)
    conn.close()
    return out


@app.post("/api/reviews")
def submit_review(payload: ReviewActionRequest) -> Dict[str, Any]:
    conn = get_conn()
    row = conn.execute("SELECT * FROM review_items WHERE id = ?", (payload.review_item_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Review item not found")
    rv = dict(row)
    now = utc_now()

    conn.execute(
        "UPDATE review_items SET status = ?, reviewer_notes = ?, resolved_at = ? WHERE id = ?",
        (payload.decision, payload.reviewer_notes or "", now, payload.review_item_id),
    )

    target_cid = payload.linked_commitment_id or rv.get("commitment_id")
    if target_cid:
        cm = conn.execute("SELECT * FROM commitments WHERE id = ?", (target_cid,)).fetchone()
        if cm:
            cmd = dict(cm)
            prev = {"task": cmd["task"], "owner": cmd["owner"], "deadline": cmd["deadline"], "status": cmd["status"]}
            new_task = payload.edited_task or cmd["task"]
            new_owner = payload.edited_owner or cmd["owner"]
            new_deadline = payload.edited_deadline or cmd["deadline"]
            new_status = cmd["status"]
            ev_type = "human_approved"

            if payload.decision == "approved":
                new_status = "active" if cmd["status"] in ("proposed", "unresolved") else cmd["status"]
                ev_type = "human_approved"
            elif payload.decision == "rejected":
                new_status = "cancelled"
                ev_type = "human_rejected"
            elif payload.decision == "edited":
                new_status = "modified"
                ev_type = "human_edited"
            elif payload.decision == "merged":
                ev_type = "merged"
            elif payload.decision == "split":
                new_status = "modified"
                ev_type = "deliverable_split"

            conn.execute(
                "UPDATE commitments SET task = ?, owner = ?, deadline = ?, status = ?, updated_at = ? WHERE id = ?",
                (new_task, new_owner, new_deadline, new_status, now, target_cid),
            )
            conn.execute(
                """INSERT INTO commitment_events (id, commitment_id, conversation_id, message_id, event_type, previous_state, new_state, evidence_text, speaker, confidence, explanation, actor_type, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Human Reviewer', 1.0, ?, 'human_reviewer', ?)""",
                (
                    str(uuid.uuid4()),
                    target_cid,
                    rv["conversation_id"],
                    rv["message_id"],
                    ev_type,
                    json.dumps(prev),
                    json.dumps({"task": new_task, "owner": new_owner, "deadline": new_deadline, "status": new_status}),
                    rv["original_text"],
                    payload.reviewer_notes or f"Human review decision: {payload.decision}",
                    now,
                ),
            )

    conn.commit()
    updated = dict(conn.execute("SELECT * FROM review_items WHERE id = ?", (payload.review_item_id,)).fetchone())
    updated["proposed_action"] = json.loads(updated["proposed_action"] or "{}")
    updated["candidate_commitments"] = json.loads(updated["candidate_commitments"] or "[]")
    conn.close()
    return updated


@app.get("/api/analytics")
def get_analytics(workspace_id: str = Query("ws-demo-001")) -> Dict[str, Any]:
    conn = get_conn()
    convs = conn.execute("SELECT * FROM conversations WHERE workspace_id = ?", (workspace_id,)).fetchall()
    commits = conn.execute("SELECT * FROM commitments WHERE workspace_id = ? AND is_archived = 0", (workspace_id,)).fetchall()
    reviews = conn.execute("SELECT * FROM review_items WHERE workspace_id = ?", (workspace_id,)).fetchall()
    msgs = conn.execute(
        "SELECT m.* FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.workspace_id = ?",
        (workspace_id,),
    ).fetchall()
    events = conn.execute(
        """SELECT ce.*, cm.commitment_code, cm.task
           FROM commitment_events ce
           JOIN commitments cm ON cm.id = ce.commitment_id
           WHERE cm.workspace_id = ?
           ORDER BY ce.created_at DESC LIMIT 20""",
        (workspace_id,),
    ).fetchall()

    status_counts: Dict[str, int] = {}
    lang_counts: Dict[str, int] = {}
    for c in commits:
        st = c["status"]
        status_counts[st] = status_counts.get(st, 0) + 1
    for m in msgs:
        lg = m["detected_language"]
        lang_counts[lg] = lang_counts.get(lg, 0) + 1

    speech_act_counts: Dict[str, int] = {}
    for m in msgs:
        sa = m["speech_act"] or "Unclassified"
        speech_act_counts[sa] = speech_act_counts.get(sa, 0) + 1

    pending_reviews = sum(1 for r in reviews if r["status"] == "pending")
    recent_activity = []
    for ev in events:
        d = dict(ev)
        d["previous_state"] = json.loads(d["previous_state"]) if d["previous_state"] else None
        d["new_state"] = json.loads(d["new_state"]) if d["new_state"] else None
        recent_activity.append(d)

    metrics = {
        "total_conversations": len(convs),
        "total_commitments": len(commits),
        "active_commitments": status_counts.get("active", 0),
        "completed_commitments": status_counts.get("completed", 0),
        "modified_commitments": status_counts.get("modified", 0),
        "cancelled_commitments": status_counts.get("cancelled", 0),
        "unresolved_commitments": status_counts.get("unresolved", 0) + status_counts.get("proposed", 0),
        "pending_reviews": pending_reviews,
        "resolved_reviews": len(reviews) - pending_reviews,
    }

    conn.close()
    return {
        "metrics": metrics,
        "status_distribution": [{"name": k, "value": v} for k, v in status_counts.items()],
        "language_distribution": [{"name": k.upper(), "value": v} for k, v in lang_counts.items()],
        "speech_act_distribution": [{"name": k, "value": v} for k, v in speech_act_counts.items()],
        "recent_activity": recent_activity,
    }


@app.get("/api/experiments")
def list_experiments(workspace_id: str = Query("ws-demo-001")) -> List[Dict[str, Any]]:
    conn = get_conn()
    exps = conn.execute("SELECT * FROM model_experiments WHERE workspace_id = ? ORDER BY created_at ASC", (workspace_id,)).fetchall()
    out = []
    for ex in exps:
        ed = dict(ex)
        res = conn.execute("SELECT * FROM evaluation_results WHERE experiment_id = ? ORDER BY evaluated_at DESC LIMIT 1", (ed["id"],)).fetchone()
        if res:
            rd = dict(res)
            rd["confusion_matrix"] = json.loads(rd["confusion_matrix"]) if rd["confusion_matrix"] else None
            rd["error_analysis"] = json.loads(rd["error_analysis"] or "[]")
            rd["is_illustrative_demo"] = bool(rd["is_illustrative_demo"])
            ed["latest_result"] = rd
        else:
            ed["latest_result"] = None
        out.append(ed)
    conn.close()
    return out


@app.post("/api/evaluate")
def run_evaluation(payload: EvaluateRequest) -> Dict[str, Any]:
    conn = get_conn()
    exp_id = payload.experiment_id
    if not exp_id:
        exp_id = str(uuid.uuid4())
        conn.execute(
            """INSERT INTO model_experiments (id, workspace_id, name, config_key, description, dataset_split, status, created_at)
               VALUES (?, ?, ?, ?, 'Custom evaluation run', 'synthetic-multilingual-v1 (train:55 / test:12)', 'evaluated', ?)""",
            (exp_id, payload.workspace_id, payload.name or f"Run ({payload.config_key})", payload.config_key, utc_now()),
        )

    metrics = nlp_engine.evaluate_configuration(payload.config_key)
    res_id = str(uuid.uuid4())
    now = utc_now()
    conn.execute("UPDATE model_experiments SET status = 'evaluated' WHERE id = ?", (exp_id,))
    conn.execute(
        """INSERT INTO evaluation_results (id, experiment_id, is_illustrative_demo, speech_act_f1, entity_extraction_f1, commitment_matching_f1, state_change_f1, final_state_accuracy, precision_macro, recall_macro, macro_f1, confusion_matrix, error_analysis, evaluated_at)
           VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            res_id,
            exp_id,
            metrics["speech_act_f1"],
            metrics["entity_extraction_f1"],
            metrics["commitment_matching_f1"],
            metrics["state_change_f1"],
            metrics["final_state_accuracy"],
            metrics["precision_macro"],
            metrics["recall_macro"],
            metrics["macro_f1"],
            json.dumps(metrics["confusion_matrix"]),
            json.dumps(metrics["error_analysis"]),
            now,
        ),
    )
    conn.commit()
    conn.close()
    return {"experiment_id": exp_id, "result_id": res_id, **metrics}


@app.get("/api/notifications")
def list_notifications(workspace_id: str = Query("ws-demo-001")) -> List[Dict[str, Any]]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM notifications WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 30",
        (workspace_id,),
    ).fetchall()
    conn.close()
    out = []
    for r in rows:
        d = dict(r)
        d["is_read"] = bool(d["is_read"])
        out.append(d)
    return out


@app.post("/api/notifications/mark-read")
def mark_notifications_read(workspace_id: str = Query("ws-demo-001")) -> Dict[str, Any]:
    conn = get_conn()
    conn.execute("UPDATE notifications SET is_read = 1 WHERE workspace_id = ?", (workspace_id,))
    conn.commit()
    conn.close()
    return {"ok": True}


@app.get("/api/feedback")
def list_feedback(workspace_id: Optional[str] = Query(None)) -> List[Dict[str, Any]]:
    conn = get_conn()
    if workspace_id:
        rows = conn.execute(
            "SELECT * FROM feedback WHERE workspace_id = ? OR workspace_id IS NULL ORDER BY created_at DESC LIMIT 50",
            (workspace_id,),
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM feedback ORDER BY created_at DESC LIMIT 50").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/feedback")
def create_feedback(payload: FeedbackCreate) -> Dict[str, Any]:
    conn = get_conn()
    fid = str(uuid.uuid4())
    now = utc_now()
    conn.execute(
        """INSERT INTO feedback (id, workspace_id, author_name, author_email, category, title, description, route_path, github_issue_url, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)""",
        (
            fid,
            payload.workspace_id,
            payload.author_name,
            payload.author_email,
            payload.category,
            payload.title.strip(),
            payload.description.strip(),
            payload.route_path,
            payload.github_issue_url,
            now,
        ),
    )
    conn.commit()
    created = dict(conn.execute("SELECT * FROM feedback WHERE id = ?", (fid,)).fetchone())
    conn.close()
    return created


# Serve built Vite SPA when deployed in unified container / single-origin hosting
DIST_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dist"))
if os.path.isdir(DIST_DIR):
    assets_dir = os.path.join(DIST_DIR, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API route not found")
        candidate = os.path.join(DIST_DIR, full_path)
        if full_path and os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(DIST_DIR, "index.html"))

