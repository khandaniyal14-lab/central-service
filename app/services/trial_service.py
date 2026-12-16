"""
Day 3: trial registration + license check for any project (Hireline, …).
"""

from __future__ import annotations

from datetime import datetime, timedelta

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.client import Client
from app.models.license import License
from app.models.plan import Plan
from app.models.project import Project
from app.models.subscription import Subscription
from app.services.license_service import create_license

TRIAL_DAYS = 30
TRIAL_PLAN_NAME = "trial"
LIFETIME_PLAN_NAME = "lifetime"
LIFETIME_EXPIRES_AT = datetime(2099, 12, 31, 23, 59, 59)


def _utcnow() -> datetime:
    return datetime.utcnow()


def _days_left(expires_at: datetime) -> int:
    if not expires_at:
        return 0
    delta = expires_at.date() - _utcnow().date()
    return max(0, delta.days)


def _status_payload(license: License, *, reason: str | None = None) -> dict:
    now = _utcnow()
    allowed = bool(license.expires_at and license.expires_at >= now)
    payload = {
        "allowed": allowed,
        "plan": license.plan,
        "features": license.features,
        "expires_at": license.expires_at.strftime("%Y-%m-%d %H:%M:%S") if license.expires_at else None,
        "days_left": _days_left(license.expires_at) if license.expires_at else 0,
        "client_id": license.client_id,
        "project_id": license.project_id,
        "machine_id": license.machine_id,
        "license_id": license.id,
        "signature": license.signature,
    }
    if reason:
        payload["reason"] = reason
    if not allowed and not reason:
        payload["reason"] = "expired"
    return payload


def find_license_for_machine(
    db: Session,
    *,
    project_id: int,
    machine_id: str,
    client_id: int | None = None,
) -> License | None:
    q = db.query(License).filter(
        License.project_id == project_id,
        License.machine_id == machine_id,
    )
    if client_id is not None:
        q = q.filter(License.client_id == client_id)

    # Prefer longest remaining / lifetime first
    return q.order_by(License.expires_at.desc()).first()


def register_trial(
    db: Session,
    *,
    project: Project,
    machine_id: str,
    client_name: str | None = None,
) -> dict:
    machine_id = machine_id.strip()
    if not machine_id:
        raise HTTPException(status_code=400, detail="machine_id is required")

    existing = find_license_for_machine(
        db,
        project_id=project.id,
        machine_id=machine_id,
    )
    if existing:
        # Never reset trial clock for the same project + machine
        return _status_payload(existing, reason="existing_license")

    plan = db.query(Plan).filter(Plan.name == TRIAL_PLAN_NAME).first()
    if not plan:
        raise HTTPException(status_code=500, detail="trial plan not seeded")

    name = (client_name or "").strip() or f"{project.name}-{machine_id[:16]}"
    client = Client(name=name, email=None)
    db.add(client)
    db.flush()

    expires_at = _utcnow() + timedelta(days=TRIAL_DAYS)
    # Normalize to end of day-ish by keeping time component from now

    sub = Subscription(
        client_id=client.id,
        project_id=project.id,
        machine_id=machine_id,
        plan_id=plan.id,
        status="active",
        expires_at=expires_at,
    )
    db.add(sub)

    license_data = create_license(plan.name, plan.features, expires_at)
    license = License(
        client_id=client.id,
        project_id=project.id,
        machine_id=machine_id,
        plan=license_data["plan"],
        features=license_data["features"],
        expires_at=license_data["expires_at"],
        signature=license_data["signature"],
    )
    db.add(license)
    db.commit()
    db.refresh(license)

    return _status_payload(license, reason="trial_created")


def check_license(
    db: Session,
    *,
    project: Project,
    machine_id: str,
    client_id: int | None = None,
) -> dict:
    machine_id = machine_id.strip()
    if not machine_id:
        raise HTTPException(status_code=400, detail="machine_id is required")

    license = find_license_for_machine(
        db,
        project_id=project.id,
        machine_id=machine_id,
        client_id=client_id,
    )
    if not license:
        return {
            "allowed": False,
            "plan": None,
            "features": None,
            "expires_at": None,
            "days_left": 0,
            "client_id": client_id,
            "project_id": project.id,
            "machine_id": machine_id,
            "license_id": None,
            "signature": None,
            "reason": "no_license",
        }

    return _status_payload(license)


def _get_plan(db: Session, name: str) -> Plan:
    plan = db.query(Plan).filter(Plan.name == name).first()
    if not plan:
        raise HTTPException(status_code=500, detail=f"{name} plan not seeded")
    return plan


def _upsert_lifetime_for_client(
    db: Session,
    *,
    client_id: int,
    project: Project | None,
    machine_id: str | None,
    plan: Plan,
) -> License:
    """Create or upgrade subscription + license to lifetime for a client."""
    expires_at = LIFETIME_EXPIRES_AT
    project_id = project.id if project else None

    # Prefer existing license for this client (+ project when known)
    q = db.query(License).filter(License.client_id == client_id)
    if project_id is not None:
        q = q.filter(
            (License.project_id == project_id) | (License.project_id.is_(None))
        )
    license = q.order_by(License.id.desc()).first()

    # Active subscriptions for this client → mark superseded, then add lifetime
    old_subs = (
        db.query(Subscription)
        .filter(
            Subscription.client_id == client_id,
            Subscription.status == "active",
        )
        .all()
    )
    for sub in old_subs:
        sub.status = "canceled"

    sub = Subscription(
        client_id=client_id,
        project_id=project_id or (license.project_id if license else None),
        machine_id=machine_id or (license.machine_id if license else None),
        plan_id=plan.id,
        status="active",
        expires_at=expires_at,
    )
    db.add(sub)

    license_data = create_license(plan.name, plan.features, expires_at)

    if license:
        if project_id is not None:
            license.project_id = project_id
        if machine_id:
            license.machine_id = machine_id
        license.plan = license_data["plan"]
        license.features = license_data["features"]
        license.expires_at = license_data["expires_at"]
        license.signature = license_data["signature"]
    else:
        if project_id is None:
            raise HTTPException(
                status_code=400,
                detail="project_id required to create a new lifetime license",
            )
        license = License(
            client_id=client_id,
            project_id=project_id,
            machine_id=machine_id,
            plan=license_data["plan"],
            features=license_data["features"],
            expires_at=license_data["expires_at"],
            signature=license_data["signature"],
        )
        db.add(license)

    db.commit()
    db.refresh(license)
    return license


def grant_lifetime_after_payment(
    db: Session,
    *,
    client_id: int,
    plan_name: str = LIFETIME_PLAN_NAME,
) -> dict:
    """Admin payment approve: upgrade client to lifetime (keeps machine if known)."""
    plan = _get_plan(db, plan_name)
    license = (
        db.query(License)
        .filter(License.client_id == client_id)
        .order_by(License.id.desc())
        .first()
    )
    project = None
    if license and license.project_id:
        project = db.query(Project).filter(Project.id == license.project_id).first()

    # If no project on license, fall back to Hireline project by name when possible
    if project is None:
        project = db.query(Project).filter(Project.name == "Hireline").first()

    updated = _upsert_lifetime_for_client(
        db,
        client_id=client_id,
        project=project,
        machine_id=license.machine_id if license else None,
        plan=plan,
    )
    return _status_payload(updated, reason="payment_approved_lifetime")


def activate_lifetime(
    db: Session,
    *,
    project: Project,
    client_id: int,
    machine_id: str,
) -> dict:
    """
    Bind lifetime license to this machine for the project.
    Requires an active lifetime subscription (usually after payment approve).
    """
    machine_id = machine_id.strip()
    if not machine_id:
        raise HTTPException(status_code=400, detail="machine_id is required")

    plan = _get_plan(db, LIFETIME_PLAN_NAME)

    lifetime_sub = (
        db.query(Subscription)
        .filter(
            Subscription.client_id == client_id,
            Subscription.plan_id == plan.id,
            Subscription.status == "active",
        )
        .order_by(Subscription.id.desc())
        .first()
    )
    if not lifetime_sub:
        raise HTTPException(
            status_code=403,
            detail="No active lifetime subscription. Approve payment first.",
        )

    existing = find_license_for_machine(
        db,
        project_id=project.id,
        machine_id=machine_id,
    )
    if existing and existing.client_id != client_id:
        raise HTTPException(
            status_code=409,
            detail="This machine already has a license for another client",
        )

    # Another machine already bound for this client+project?
    bound = (
        db.query(License)
        .filter(
            License.client_id == client_id,
            License.project_id == project.id,
            License.machine_id.isnot(None),
            License.machine_id != machine_id,
            License.plan == LIFETIME_PLAN_NAME,
        )
        .first()
    )
    if bound:
        raise HTTPException(
            status_code=409,
            detail=f"Lifetime already bound to machine_id={bound.machine_id}",
        )

    updated = _upsert_lifetime_for_client(
        db,
        client_id=client_id,
        project=project,
        machine_id=machine_id,
        plan=plan,
    )
    return _status_payload(updated, reason="lifetime_activated")
