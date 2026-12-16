"""
Day 1 seed: Hireline project + trial / lifetime plans.
Idempotent — safe to run on every startup.
"""

from __future__ import annotations

import os
import secrets

from sqlalchemy.orm import Session

from app.models.plan import Plan
from app.models.project import Project

HIRELINE_PROJECT_NAME = "Hireline"

# Shared feature set for Hireline (other apps can use different plans later)
HIRELINE_FEATURES = "dashboard,jobs,scoring,email,upload"

TRIAL_PLAN = {
    "name": "trial",
    "features": HIRELINE_FEATURES,
    "price": 0,
}

LIFETIME_PLAN = {
    "name": "lifetime",
    "features": HIRELINE_FEATURES,
    "price": 0,  # set real price in admin when you sell
}


def _ensure_plan(db: Session, spec: dict) -> Plan:
    plan = db.query(Plan).filter(Plan.name == spec["name"]).first()
    if plan:
        # Keep features in sync if you update the constant later
        if plan.features != spec["features"]:
            plan.features = spec["features"]
            db.commit()
            db.refresh(plan)
        return plan

    plan = Plan(
        name=spec["name"],
        features=spec["features"],
        price=spec["price"],
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    print(f"[seed] Created plan: {plan.name} (id={plan.id})")
    return plan


def _ensure_hireline_project(db: Session) -> Project:
    project = db.query(Project).filter(Project.name == HIRELINE_PROJECT_NAME).first()
    if project:
        return project

    api_key = (os.getenv("HIRELINE_API_KEY") or "").strip()
    if not api_key:
        api_key = secrets.token_hex(32)

    project = Project(name=HIRELINE_PROJECT_NAME, api_key=api_key)
    db.add(project)
    db.commit()
    db.refresh(project)
    print(f"[seed] Created project: {project.name} (id={project.id})")
    print(f"[seed] Hireline API key: {project.api_key}")
    print("[seed] Copy this into HR_Agent/backend/.env as HIRELINE_API_KEY=")
    return project


def seed_day1(db: Session) -> dict:
    """
    Ensure trial + lifetime plans and Hireline project exist.
    Returns a summary for logs / health endpoint.
    """
    trial = _ensure_plan(db, TRIAL_PLAN)
    lifetime = _ensure_plan(db, LIFETIME_PLAN)
    hireline = _ensure_hireline_project(db)

    summary = {
        "project": {
            "id": hireline.id,
            "name": hireline.name,
            "api_key": hireline.api_key,
        },
        "plans": [
            {"id": trial.id, "name": trial.name, "price": trial.price, "features": trial.features},
            {
                "id": lifetime.id,
                "name": lifetime.name,
                "price": lifetime.price,
                "features": lifetime.features,
            },
        ],
        "central_url": os.getenv("BASE_URL", "http://localhost:7000"),
    }
    print(
        f"[seed] Day 1 ready | Central={summary['central_url']} | "
        f"project_id={hireline.id} | plans=trial,lifetime"
    )
    return summary
