"""Central admin console APIs (JWT required)."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.deps import get_db, require_admin, require_staff
from app.models.user import User
from app.services import admin_service
from app.services.delete_service import delete_client, delete_payment, delete_project

router = APIRouter(prefix="/admin", tags=["Admin"])


class CreateAppRequest(BaseModel):
    name: str


class SubmitPaymentRequest(BaseModel):
    client_id: int
    transaction_id: str


@router.get("/inbox/payments")
def get_inbox_payments(
    _: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    return admin_service.inbox_payments(db)


@router.get("/customers")
def get_customers(
    q: str | None = None,
    _: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    return admin_service.list_customers(db, q=q)


@router.get("/customers/{client_id}")
def get_customer(
    client_id: int,
    _: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    return admin_service.get_customer(db, client_id)


@router.post("/customers/{client_id}/grant-lifetime")
def grant_customer_lifetime(
    client_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return admin_service.grant_lifetime(db, client_id)


@router.post("/customers/{client_id}/reset-trial")
def reset_customer_trial(
    client_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return admin_service.reset_trial(db, client_id)


@router.post("/customers/{client_id}/revoke")
def revoke_customer(
    client_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return admin_service.revoke_license(db, client_id)


@router.delete("/customers/{client_id}")
def remove_customer(
    client_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return delete_client(db, client_id)


@router.get("/apps")
def get_apps(
    _: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    # Never return full keys in list — only masked
    apps = admin_service.list_apps(db)
    return [
        {
            "id": app["id"],
            "name": app["name"],
            "api_key_masked": app["api_key_masked"],
        }
        for app in apps
    ]


@router.post("/apps")
def create_app(
    data: CreateAppRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return admin_service.create_app(db, data.name)


@router.post("/apps/{project_id}/rotate-key")
def rotate_app_key(
    project_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return admin_service.rotate_api_key(db, project_id)


@router.delete("/apps/{project_id}")
def remove_app(
    project_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return delete_project(db, project_id)


@router.post("/payments/submit")
def submit_payment_admin(
    data: SubmitPaymentRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    from app.models.payment_request import PaymentRequest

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


@router.post("/payments/{payment_id}/approve")
def approve_payment_admin(
    payment_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    from datetime import datetime

    from app.models.payment_request import PaymentRequest
    from app.services.trial_service import LIFETIME_PLAN_NAME, grant_lifetime_after_payment

    req = db.query(PaymentRequest).filter(PaymentRequest.id == payment_id).first()
    if not req:
        from fastapi import HTTPException

        raise HTTPException(status_code=404, detail="Request not found")

    if req.status != "approved":
        req.status = "approved"
        db.commit()

    status = grant_lifetime_after_payment(
        db,
        client_id=req.client_id,
        plan_name=LIFETIME_PLAN_NAME,
    )
    return {
        "message": "Subscription activated",
        "payment_id": req.id,
        "client_id": req.client_id,
        "approved_at": datetime.utcnow().isoformat(),
        "license": status,
    }


@router.delete("/payments/{payment_id}")
def remove_payment_admin(
    payment_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return delete_payment(db, payment_id)
