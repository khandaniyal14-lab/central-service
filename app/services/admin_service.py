"""Admin/support operations for Central console."""

from __future__ import annotations

import secrets
from datetime import datetime, timedelta

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.deps import mask_api_key
from app.models.client import Client
from app.models.license import License
from app.models.payment_request import PaymentRequest
from app.models.plan import Plan
from app.models.project import Project
from app.models.subscription import Subscription
from app.services.license_service import create_license
from app.services.trial_service import (
    TRIAL_DAYS,
    TRIAL_PLAN_NAME,
    _days_left,
    _status_payload,
    grant_lifetime_after_payment,
)


def _utcnow() -> datetime:
    return datetime.utcnow()


def list_customers(db: Session, q: str | None = None) -> list[dict]:
    clients = db.query(Client).order_by(Client.id.desc()).all()
    rows = []
    needle = (q or "").strip().lower()
    for client in clients:
        license = (
            db.query(License)
            .filter(License.client_id == client.id)
            .order_by(License.id.desc())
            .first()
        )
        if needle:
            hay = " ".join(
                [
                    str(client.id),
                    client.name or "",
                    client.email or "",
                    str(license.machine_id or "") if license else "",
                    str(license.plan or "") if license else "",
                ]
            ).lower()
            if needle not in hay:
                continue
        rows.append(
            {
                "id": client.id,
                "name": client.name,
                "email": client.email,
                "plan": license.plan if license else None,
                "expires_at": license.expires_at.strftime("%Y-%m-%d") if license and license.expires_at else None,
                "days_left": _days_left(license.expires_at) if license and license.expires_at else None,
                "machine_id": license.machine_id if license else None,
                "project_id": license.project_id if license else None,
            }
        )
    return rows


def get_customer(db: Session, client_id: int) -> dict:
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    licenses = (
        db.query(License)
        .filter(License.client_id == client_id)
        .order_by(License.id.desc())
        .all()
    )
    subscriptions = (
        db.query(Subscription)
        .filter(Subscription.client_id == client_id)
        .order_by(Subscription.id.desc())
        .all()
    )
    payments = (
        db.query(PaymentRequest)
        .filter(PaymentRequest.client_id == client_id)
        .order_by(PaymentRequest.id.desc())
        .all()
    )
    latest = licenses[0] if licenses else None

    return {
        "id": client.id,
        "name": client.name,
        "email": client.email,
        "plan": latest.plan if latest else None,
        "expires_at": latest.expires_at.strftime("%Y-%m-%d %H:%M:%S") if latest and latest.expires_at else None,
        "days_left": _days_left(latest.expires_at) if latest and latest.expires_at else None,
        "machine_id": latest.machine_id if latest else None,
        "project_id": latest.project_id if latest else None,
        "licenses": [
            {
                "id": row.id,
                "plan": row.plan,
                "project_id": row.project_id,
                "machine_id": row.machine_id,
                "expires_at": row.expires_at.strftime("%Y-%m-%d") if row.expires_at else None,
                "features": row.features,
            }
            for row in licenses
        ],
        "subscriptions": [
            {
                "id": row.id,
                "plan_id": row.plan_id,
                "status": row.status,
                "project_id": row.project_id,
                "machine_id": row.machine_id,
                "expires_at": row.expires_at.strftime("%Y-%m-%d") if row.expires_at else None,
            }
            for row in subscriptions
        ],
        "payments": [
            {
                "id": row.id,
                "transaction_id": row.transaction_id,
                "status": row.status,
            }
            for row in payments
        ],
    }


def grant_lifetime(db: Session, client_id: int) -> dict:
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    status = grant_lifetime_after_payment(db, client_id=client_id)
    return {"message": "Lifetime granted", "client_id": client_id, "license": status}


def reset_trial(db: Session, client_id: int) -> dict:
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    plan = db.query(Plan).filter(Plan.name == TRIAL_PLAN_NAME).first()
    if not plan:
        raise HTTPException(status_code=500, detail="trial plan not seeded")

    license = (
        db.query(License)
        .filter(License.client_id == client_id)
        .order_by(License.id.desc())
        .first()
    )
    if not license:
        raise HTTPException(status_code=404, detail="No license found for client")

    expires_at = _utcnow() + timedelta(days=TRIAL_DAYS)
    for sub in (
        db.query(Subscription)
        .filter(Subscription.client_id == client_id, Subscription.status == "active")
        .all()
    ):
        sub.status = "canceled"

    sub = Subscription(
        client_id=client_id,
        project_id=license.project_id,
        machine_id=license.machine_id,
        plan_id=plan.id,
        status="active",
        expires_at=expires_at,
    )
    db.add(sub)

    license_data = create_license(plan.name, plan.features, expires_at)
    license.plan = license_data["plan"]
    license.features = license_data["features"]
    license.expires_at = license_data["expires_at"]
    license.signature = license_data["signature"]
    db.commit()
    db.refresh(license)

    return {
        "message": "Reset to trial",
        "client_id": client_id,
        "license": _status_payload(license, reason="admin_reset_trial"),
    }


def revoke_license(db: Session, client_id: int) -> dict:
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    license = (
        db.query(License)
        .filter(License.client_id == client_id)
        .order_by(License.id.desc())
        .first()
    )
    if not license:
        raise HTTPException(status_code=404, detail="No license found for client")

    for sub in (
        db.query(Subscription)
        .filter(Subscription.client_id == client_id, Subscription.status == "active")
        .all()
    ):
        sub.status = "canceled"

    license.expires_at = _utcnow() - timedelta(days=1)
    license.plan = "revoked"
    db.commit()
    db.refresh(license)

    return {
        "message": "License revoked",
        "client_id": client_id,
        "license": _status_payload(license, reason="admin_revoked"),
    }


def list_apps(db: Session) -> list[dict]:
    projects = db.query(Project).order_by(Project.id.asc()).all()
    return [
        {
            "id": project.id,
            "name": project.name,
            "api_key_masked": mask_api_key(project.api_key),
            "api_key_full": project.api_key,
        }
        for project in projects
    ]


def create_app(db: Session, name: str) -> dict:
    name = (name or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="name is required")
    existing = db.query(Project).filter(Project.name == name).first()
    if existing:
        raise HTTPException(status_code=409, detail="Project name already exists")

    api_key = secrets.token_hex(32)
    project = Project(name=name, api_key=api_key)
    db.add(project)
    db.commit()
    db.refresh(project)
    return {
        "project_id": project.id,
        "name": project.name,
        "api_key": project.api_key,
        "api_key_masked": mask_api_key(project.api_key),
        "message": "Project created — copy the API key now",
    }


def rotate_api_key(db: Session, project_id: int) -> dict:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    project.api_key = secrets.token_hex(32)
    db.commit()
    db.refresh(project)
    return {
        "project_id": project.id,
        "name": project.name,
        "api_key": project.api_key,
        "api_key_masked": mask_api_key(project.api_key),
        "message": "API key rotated — update app .env",
    }


def inbox_payments(db: Session) -> list[dict]:
    rows = db.query(PaymentRequest).order_by(PaymentRequest.id.desc()).all()
    return [
        {
            "id": row.id,
            "client_id": row.client_id,
            "transaction_id": row.transaction_id,
            "status": row.status,
        }
        for row in rows
    ]
