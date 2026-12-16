from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db import SessionLocal
from app.models.plan import Plan
from app.models.project import Project
from app.models.subscription import Subscription

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class SubscriptionCreate(BaseModel):
    client_id: int
    plan: str
    expires_at: str  # MM/DD/YYYY
    project_id: int | None = None
    machine_id: str | None = None


@router.post("/create")
def create_subscription(data: SubscriptionCreate, db: Session = Depends(get_db)):
    try:
        expires_at_dt = datetime.strptime(data.expires_at, "%m/%d/%Y")
    except ValueError:
        raise HTTPException(status_code=400, detail="expires_at must be in MM/DD/YYYY format")

    plan = db.query(Plan).filter(Plan.name == data.plan).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    machine_id = (data.machine_id or "").strip() or None

    if data.project_id is not None:
        project = db.query(Project).filter(Project.id == data.project_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

    sub = Subscription(
        client_id=data.client_id,
        project_id=data.project_id,
        machine_id=machine_id,
        plan_id=plan.id,
        status="active",
        expires_at=expires_at_dt,
    )

    db.add(sub)
    db.commit()
    db.refresh(sub)

    return {
        "subscription_id": sub.id,
        "client_id": sub.client_id,
        "project_id": sub.project_id,
        "machine_id": sub.machine_id,
        "plan_name": plan.name,
        "expires_at": sub.expires_at.strftime("%Y-%m-%d %H:%M:%S"),
        "status": sub.status,
    }


@router.get("/list")
def list_subscriptions(db: Session = Depends(get_db)):
    subs = db.query(Subscription).all()
    return [
        {
            "id": sub.id,
            "client_id": sub.client_id,
            "project_id": sub.project_id,
            "machine_id": sub.machine_id,
            "plan_id": sub.plan_id,
            "status": sub.status,
            "expires_at": sub.expires_at.strftime("%Y-%m-%d %H:%M:%S") if sub.expires_at else None,
        }
        for sub in subs
    ]
