from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.deps import get_db, require_admin, require_staff
from app.models.payment_request import PaymentRequest
from app.models.user import User
from app.services.delete_service import delete_payment
from app.services.trial_service import LIFETIME_PLAN_NAME, grant_lifetime_after_payment

router = APIRouter()


class PaymentRequestCreate(BaseModel):
    client_id: int
    transaction_id: str


class PaymentApproveRequest(BaseModel):
    request_id: int
    plan: str = LIFETIME_PLAN_NAME


@router.post("/submit")
def submit_payment(
    data: PaymentRequestCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    req = PaymentRequest(
        client_id=data.client_id,
        transaction_id=data.transaction_id,
        status="pending",
    )
    db.add(req)
    db.commit()
    db.refresh(req)

    return {
        "payment_id": req.id,
        "client_id": req.client_id,
        "transaction_id": req.transaction_id,
        "status": req.status,
        "message": "Payment request submitted",
    }


@router.post("/approve")
def approve_payment(
    data: PaymentApproveRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """
    Approve payment and grant lifetime (default) for that client.
    Body matches Central frontend: { "request_id": N, "plan": "lifetime" }.
    """
    req = db.query(PaymentRequest).filter(PaymentRequest.id == data.request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    if req.status == "approved":
        # Idempotent: still return current lifetime status
        status = grant_lifetime_after_payment(
            db,
            client_id=req.client_id,
            plan_name=data.plan or LIFETIME_PLAN_NAME,
        )
        return {
            "message": "Payment already approved",
            "payment_id": req.id,
            "client_id": req.client_id,
            "license": status,
        }

    req.status = "approved"
    db.commit()

    status = grant_lifetime_after_payment(
        db,
        client_id=req.client_id,
        plan_name=data.plan or LIFETIME_PLAN_NAME,
    )

    return {
        "message": "Subscription activated",
        "payment_id": req.id,
        "client_id": req.client_id,
        "approved_at": datetime.utcnow().isoformat(),
        "license": status,
    }


@router.get("/list")
def list_payments(_: User = Depends(require_staff), db: Session = Depends(get_db)):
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


@router.delete("/{payment_id}")
def remove_payment(
    payment_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Delete a payment request row."""
    return delete_payment(db, payment_id)
