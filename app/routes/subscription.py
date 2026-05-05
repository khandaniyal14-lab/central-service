from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from app.db import SessionLocal
from app.models.subscription import Subscription
from app.models.plan import Plan
from pydantic import BaseModel

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Pydantic model for request
class SubscriptionCreate(BaseModel):
    client_id: int
    plan: str
    expires_at: str  # frontend provides expiry date string in MM/DD/YYYY

@router.post("/create")
def create_subscription(data: SubscriptionCreate, db: Session = Depends(get_db)):

    # parse expiry date string like the license route
    try:
        expires_at_dt = datetime.strptime(data.expires_at, "%m/%d/%Y")
    except ValueError:
        raise HTTPException(status_code=400, detail="expires_at must be in MM/DD/YYYY format")

    plan = db.query(Plan).filter(Plan.name == data.plan).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    sub = Subscription(
        client_id=data.client_id,
        plan_id=plan.id,
        status="active",
        expires_at=expires_at_dt
    )

    db.add(sub)
    db.commit()
    db.refresh(sub)

    return {
        "subscription_id": sub.id,
        "client_id": sub.client_id,
        "plan_name": plan.name,
        "expires_at": sub.expires_at.strftime("%Y-%m-%d %H:%M:%S"),
        "status": sub.status
    }