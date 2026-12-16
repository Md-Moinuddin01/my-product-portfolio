"""
SQLite local persistence mirroring the 14-table Supabase PostgreSQL schema.
Seeds 'PromiseTrace Demo Workspace' with synthetic multilingual sample conversations.
"""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

DB_PATH = os.path.join(os.path.dirname(__file__), "promisetrace.db")


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS profiles (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL,
            role_title TEXT DEFAULT 'Product Lead',
            preferred_language TEXT DEFAULT 'auto',
            notification_preferences TEXT NOT NULL,
            privacy_settings TEXT NOT NULL,
            model_preferences TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS workspaces (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            slug TEXT UNIQUE NOT NULL,
            description TEXT,
            is_demo INTEGER NOT NULL DEFAULT 0,
            owner_id TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS workspace_members (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
            user_id TEXT NOT NULL,
            email TEXT NOT NULL,
            full_name TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'member',
            joined_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            code TEXT NOT NULL,
            description TEXT,
            status TEXT NOT NULL DEFAULT 'active',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS conversations (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
            project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
            title TEXT NOT NULL,
            source_type TEXT NOT NULL DEFAULT 'manual',
            original_language TEXT NOT NULL DEFAULT 'auto',
            participants TEXT NOT NULL DEFAULT '[]',
            message_count INTEGER NOT NULL DEFAULT 0,
            analysis_status TEXT NOT NULL DEFAULT 'pending',
            commitments_detected INTEGER NOT NULL DEFAULT 0,
            is_synthetic INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS messages (
            id TEXT PRIMARY KEY,
            conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
            sequence_index INTEGER NOT NULL,
            speaker TEXT NOT NULL,
            original_text TEXT NOT NULL,
            normalized_text TEXT,
            detected_language TEXT NOT NULL DEFAULT 'en',
            message_timestamp TEXT NOT NULL,
            speech_act TEXT,
            classification_confidence REAL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS commitments (
            id TEXT PRIMARY KEY,
            commitment_code TEXT NOT NULL,
            workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
            project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
            conversation_id TEXT REFERENCES conversations(id) ON DELETE SET NULL,
            task TEXT NOT NULL,
            deliverables TEXT NOT NULL DEFAULT '[]',
            owner TEXT NOT NULL,
            deadline TEXT,
            status TEXT NOT NULL DEFAULT 'active',
            confidence REAL NOT NULL DEFAULT 0.0,
            similarity_score REAL,
            original_language TEXT NOT NULL DEFAULT 'en',
            supporting_message_id TEXT,
            supporting_quote TEXT,
            ambiguity_note TEXT,
            is_archived INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS commitment_events (
            id TEXT PRIMARY KEY,
            commitment_id TEXT NOT NULL REFERENCES commitments(id) ON DELETE CASCADE,
            conversation_id TEXT,
            message_id TEXT,
            event_type TEXT NOT NULL,
            previous_state TEXT,
            new_state TEXT,
            evidence_text TEXT NOT NULL,
            speaker TEXT,
            confidence REAL,
            similarity_score REAL,
            explanation TEXT,
            actor_type TEXT NOT NULL DEFAULT 'nlp_engine',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS extracted_entities (
            id TEXT PRIMARY KEY,
            message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
            conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
            entity_type TEXT NOT NULL,
            entity_value TEXT NOT NULL,
            normalized_value TEXT,
            confidence REAL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS predictions (
            id TEXT PRIMARY KEY,
            conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
            message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
            model_name TEXT NOT NULL,
            speech_act TEXT NOT NULL,
            classification_confidence REAL NOT NULL,
            matched_commitment_id TEXT,
            similarity_score REAL,
            matching_evidence TEXT,
            candidate_matches TEXT NOT NULL DEFAULT '[]',
            change_type TEXT NOT NULL,
            uncertainty_explanation TEXT,
            is_demo_mode INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS review_items (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
            conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
            message_id TEXT,
            commitment_id TEXT,
            reason_category TEXT NOT NULL,
            summary TEXT NOT NULL,
            original_text TEXT NOT NULL,
            normalized_text TEXT,
            proposed_action TEXT NOT NULL DEFAULT '{}',
            candidate_commitments TEXT NOT NULL DEFAULT '[]',
            confidence REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            reviewer_notes TEXT,
            resolved_at TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS model_experiments (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            config_key TEXT NOT NULL,
            description TEXT,
            dataset_split TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'not_evaluated',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS evaluation_results (
            id TEXT PRIMARY KEY,
            experiment_id TEXT NOT NULL REFERENCES model_experiments(id) ON DELETE CASCADE,
            is_illustrative_demo INTEGER NOT NULL DEFAULT 0,
            speech_act_f1 REAL,
            entity_extraction_f1 REAL,
            commitment_matching_f1 REAL,
            state_change_f1 REAL,
            final_state_accuracy REAL,
            precision_macro REAL,
            recall_macro REAL,
            macro_f1 REAL,
            confusion_matrix TEXT,
            error_analysis TEXT NOT NULL DEFAULT '[]',
            evaluated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
            category TEXT NOT NULL,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            link_path TEXT,
            is_read INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS feedback (
            id TEXT PRIMARY KEY,
            workspace_id TEXT,
            author_name TEXT NOT NULL DEFAULT 'Anonymous',
            author_email TEXT,
            category TEXT NOT NULL DEFAULT 'general',
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            route_path TEXT,
            github_issue_url TEXT,
            status TEXT NOT NULL DEFAULT 'open',
            created_at TEXT NOT NULL
        );
        """
    )
    conn.commit()
    seed_demo_workspace(conn)
    conn.close()


def seed_demo_workspace(conn: sqlite3.Connection) -> None:
    existing = conn.execute("SELECT id FROM workspaces WHERE slug = 'promisetrace-demo'").fetchone()
    if existing:
        return

    from backend.nlp_engine import nlp_engine

    now = utc_now()
    user_id = "user-demo-lead"
    ws_id = "ws-demo-001"

    conn.execute(
        """INSERT INTO profiles (id, email, full_name, role_title, preferred_language, notification_preferences, privacy_settings, model_preferences, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            user_id,
            "arjun@promisetrace.ai",
            "Arjun Mehta",
            "Engineering & NLP Lead",
            "auto",
            json.dumps({"new_commitments": True, "deadline_drift": True, "human_review": True, "cancellations": True}),
            json.dumps({"preserve_original_text": True, "mask_pii_exports": False, "retention_days": 365}),
            json.dumps({"model_id": "proposed", "confidence_threshold": 0.72, "auto_queue_ambiguous": True}),
            now,
        ),
    )

    conn.execute(
        "INSERT INTO workspaces (id, name, slug, description, is_demo, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (
            ws_id,
            "PromiseTrace Demo Workspace",
            "promisetrace-demo",
            "Synthetic multilingual example workspace demonstrating English, Hindi, and Hinglish commitment tracking.",
            1,
            user_id,
            now,
        ),
    )

    members = [
        (user_id, "arjun@promisetrace.ai", "Arjun Mehta", "owner"),
        ("user-priya", "priya@promisetrace.ai", "Priya Nair", "admin"),
        ("user-rohan", "rohan@promisetrace.ai", "Rohan Kapoor", "reviewer"),
        ("user-neha", "neha@promisetrace.ai", "Neha Verma", "member"),
    ]
    for uid, email, name, role in members:
        conn.execute(
            "INSERT INTO workspace_members (id, workspace_id, user_id, email, full_name, role, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), ws_id, uid, email, name, role, now),
        )

    proj_web = "proj-core-web"
    proj_api = "proj-api-pay"
    proj_mob = "proj-mobile"
    for pid, name, code, desc in [
        (proj_web, "Core Web Launch", "WEB-Q4", "Marketing & product web surface rollout"),
        (proj_api, "API & Payments", "API-PAY", "Webhook, billing, and invoice generation pipeline"),
        (proj_mob, "Mobile Onboarding", "MOB-ONB", "Multilingual onboarding & QA suite"),
    ]:
        conn.execute(
            "INSERT INTO projects (id, workspace_id, name, code, description, status, created_at) VALUES (?, ?, ?, ?, ?, 'active', ?)",
            (pid, ws_id, name, code, desc, now),
        )

    sample_convs = [
        {
            "id": "conv-sample-1",
            "project_id": proj_web,
            "title": "Sample 1: Task Assignment & Acceptance (EN + Hinglish)",
            "language": "hinglish",
            "messages": [
                {"speaker": "Arjun", "timestamp": "2026-12-10T09:15:00Z", "original_text": "Priya, can you take ownership of the landing page hero and pricing section this sprint?"},
                {"speaker": "Priya", "timestamp": "2026-12-10T09:17:00Z", "original_text": "Frontend mera hai, Friday tak ready kar dunga."},
                {"speaker": "Arjun", "timestamp": "2026-12-10T09:18:30Z", "original_text": "Sounds good, works for me. Let's lock Friday 5 PM."},
                {"speaker": "Rohan", "timestamp": "2026-12-10T09:20:00Z", "original_text": "Haan, kal tak kar dunga analytics event hookup bhi."},
            ],
        },
        {
            "id": "conv-sample-2",
            "project_id": proj_api,
            "title": "Sample 2: Deadline Change & Deliverable Split (EN + Hinglish)",
            "language": "mixed",
            "messages": [
                {"speaker": "Rohan", "timestamp": "2026-12-11T10:00:00Z", "original_text": "I'll finish the homepage integration and billing webhook by Friday."},
                {"speaker": "Neha", "timestamp": "2026-12-11T10:05:00Z", "original_text": "Great, please also check invoice PDF exports."},
                {"speaker": "Rohan", "timestamp": "2026-12-12T14:20:00Z", "original_text": "Actually Thursday ko basic version bhejunga, and full billing webhook needs until Monday."},
                {"speaker": "Neha", "timestamp": "2026-12-13T11:10:00Z", "original_text": "Abhi complete nahi hua, Monday tak ho jayega?"},
                {"speaker": "Rohan", "timestamp": "2026-12-13T11:14:00Z", "original_text": "Main shayad next week kar paunga edge-case retries."},
            ],
        },
        {
            "id": "conv-sample-3",
            "project_id": proj_mob,
            "title": "Sample 3: Cancellation & Reassignment (EN + Hindi + Hinglish)",
            "language": "mixed",
            "messages": [
                {"speaker": "Neha", "timestamp": "2026-12-13T09:00:00Z", "original_text": "I will build the legacy XML importer script by Wednesday."},
                {"speaker": "Arjun", "timestamp": "2026-12-13T16:30:00Z", "original_text": "Ye task cancel kar dete hain, customers moved to JSON."},
                {"speaker": "Priya", "timestamp": "2026-12-14T08:45:00Z", "original_text": "I'll handle the mobile QA checklist by Thursday."},
                {"speaker": "Priya", "timestamp": "2026-12-14T15:10:00Z", "original_text": "Actually, Neha will take over the mobile QA checklist instead of me."},
                {"speaker": "Neha", "timestamp": "2026-12-15T10:00:00Z", "original_text": "Mobile QA checklist complete ho gaya hai."},
            ],
        },
    ]

    for sc in sample_convs:
        participants = sorted(list({m["speaker"] for m in sc["messages"]}))
        proj_name = conn.execute("SELECT name FROM projects WHERE id = ?", (sc["project_id"],)).fetchone()["name"]
        analysis = nlp_engine.analyze_conversation(sc["messages"], project_name=proj_name, language_hint="auto", is_demo_mode=False)

        conn.execute(
            """INSERT INTO conversations (id, workspace_id, project_id, title, source_type, original_language, participants, message_count, analysis_status, commitments_detected, is_synthetic, created_at)
               VALUES (?, ?, ?, ?, 'sample', ?, ?, ?, ?, ?, 1, ?)""",
            (
                sc["id"],
                ws_id,
                sc["project_id"],
                sc["title"],
                sc["language"],
                json.dumps(participants),
                len(sc["messages"]),
                "needs_review" if analysis["review_items"] else "analyzed",
                len(analysis["commitments"]),
                now,
            ),
        )

        for m_res in analysis["message_analyses"]:
            conn.execute(
                """INSERT INTO messages (id, conversation_id, sequence_index, speaker, original_text, normalized_text, detected_language, message_timestamp, speech_act, classification_confidence, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    m_res["message_id"],
                    sc["id"],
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
                    (
                        str(uuid.uuid4()),
                        m_res["message_id"],
                        sc["id"],
                        ent["entity_type"],
                        ent["entity_value"],
                        ent["normalized_value"],
                        ent["confidence"],
                        now,
                    ),
                )
            conn.execute(
                """INSERT INTO predictions (id, conversation_id, message_id, model_name, speech_act, classification_confidence, matched_commitment_id, similarity_score, matching_evidence, candidate_matches, change_type, uncertainty_explanation, is_demo_mode, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)""",
                (
                    str(uuid.uuid4()),
                    sc["id"],
                    m_res["message_id"],
                    "proposed",
                    m_res["speech_act"],
                    m_res["classification_confidence"],
                    m_res["matching"]["matched_commitment_id"],
                    m_res["matching"]["similarity_score"],
                    m_res["matching"]["matching_evidence"],
                    json.dumps(m_res["matching"]["candidate_matches"]),
                    m_res["change_type"],
                    m_res["uncertainty_explanation"],
                    now,
                ),
            )

        for c in analysis["commitments"]:
            conn.execute(
                """INSERT INTO commitments (id, commitment_code, workspace_id, project_id, conversation_id, task, deliverables, owner, deadline, status, confidence, similarity_score, original_language, supporting_message_id, supporting_quote, ambiguity_note, is_archived, created_at, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)""",
                (
                    c["id"],
                    c["commitment_code"],
                    ws_id,
                    sc["project_id"],
                    sc["id"],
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

        for ev in analysis["events"]:
            conn.execute(
                """INSERT INTO commitment_events (id, commitment_id, conversation_id, message_id, event_type, previous_state, new_state, evidence_text, speaker, confidence, similarity_score, explanation, actor_type, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'nlp_engine', ?)""",
                (
                    ev["id"],
                    ev["commitment_id"],
                    sc["id"],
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
                    ws_id,
                    sc["id"],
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

    # Seed the 5 research model configurations — honestly marked "not_evaluated" until evaluated
    experiments = [
        ("exp-base-a", "Baseline A: TF-IDF + Logistic Regression", "baseline_a", "Raw surface TF-IDF n-grams with Logistic Regression without Hinglish normalization.", "synthetic-multilingual-v1 (train:55 / test:12)"),
        ("exp-base-b", "Baseline B: Normalized Cosine Matching", "baseline_b", "Normalized TF-IDF vector cosine nearest-neighbor similarity without state tracking.", "synthetic-multilingual-v1 (train:55 / test:12)"),
        ("exp-prop", "Proposed: Speech-Act + Semantic Matching + State Tracker", "proposed", "Full PromiseTrace pipeline combining multilingual normalization, calibrated speech-act classification, entity-weighted matching, and drift state tracking.", "synthetic-multilingual-v1 (train:55 / test:12)"),
        ("exp-abl-a", "Ablation A: Proposed w/o Speech-Act Classifier", "ablation_a", "Removes supervised speech-act classifier and relies on surface lexicon triggers.", "synthetic-multilingual-v1 (train:55 / test:12)"),
        ("exp-abl-b", "Ablation B: Proposed w/o Conversational History", "ablation_b", "Single-turn analysis without cross-message commitment linking or state memory.", "synthetic-multilingual-v1 (train:55 / test:12)"),
    ]
    for eid, name, key, desc, split in experiments:
        conn.execute(
            """INSERT INTO model_experiments (id, workspace_id, name, config_key, description, dataset_split, status, created_at)
               VALUES (?, ?, ?, ?, ?, ?, 'not_evaluated', ?)""",
            (eid, ws_id, name, key, desc, split, now),
        )

    # Seed initial notifications
    notifs = [
        ("deadline_drift", "Deadline Drift Detected", "Rohan shifted billing webhook from Friday to Monday in Sample 2.", "/commitments"),
        ("review_needed", "Ambiguous Commitment Flagged", "\"Main shayad next week kar paunga\" queued for human review.", "/review"),
        ("cancelled", "Task Explicitly Cancelled", "Legacy XML importer task cancelled by Arjun.", "/commitments"),
    ]
    for cat, title, body, link in notifs:
        conn.execute(
            "INSERT INTO notifications (id, workspace_id, category, title, body, link_path, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)",
            (str(uuid.uuid4()), ws_id, cat, title, body, link, now),
        )

    conn.commit()
