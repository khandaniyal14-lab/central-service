from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db import SessionLocal
from app.models.payment_request import PaymentRequest
from app.models.subscription import Subscription
from datetime import datetime, timedelta
from pydantic import BaseModel
router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class PaymentRequestCreate(BaseModel):
    client_id: int
    transaction_id: str

@router.post("/submit")
def submit_payment(data: PaymentRequestCreate, db: Session = Depends(get_db)):
    req = PaymentRequest(
        client_id=data.client_id,
        transaction_id=data.transaction_id
    )

    db.add(req)
    db.commit()
    db.refresh(req)

    return {
        "payment_id": req.id,
        "client_id": req.client_id,
        "transaction_id": req.transaction_id,
        "message": "Payment request submitted"
    }

@router.post("/approve")
def approve_payment(request_id: int, db: Session = Depends(get_db)):

    req = db.query(PaymentRequest).filter(PaymentRequest.id == request_id).first()

    if not req:
        return {"error": "Request not found"}

    req.status = "approved"

    # create subscription
    sub = Subscription(
        client_id=req.client_id,
        plan_id=2,  # Pro plan
        status="active",
        expires_at=datetime.utcnow() + timedelta(days=30)
    )

    db.add(sub)
    db.commit()

    return {"message": "Subscription activated"}