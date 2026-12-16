"""Hard-delete helpers for Central admin dashboard."""

from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.client import Client
from app.models.license import License
from app.models.payment_request import PaymentRequest
from app.models.project import Project
from app.models.subscription import Subscription


def delete_payment(db: Session, payment_id: int) -> dict:
    row = db.query(PaymentRequest).filter(PaymentRequest.id == payment_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Payment not found")

    db.delete(row)
    db.commit()
    return {"message": "Payment deleted", "payment_id": payment_id}


def delete_license(db: Session, license_id: int) -> dict:
    row = db.query(License).filter(License.id == license_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="License not found")

    db.delete(row)
    db.commit()
    return {"message": "License deleted", "license_id": license_id}


def delete_project(db: Session, project_id: int) -> dict:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    licenses_removed = (
        db.query(License).filter(License.project_id == project_id).delete(synchronize_session=False)
    )
    subscriptions_removed = (
        db.query(Subscription)
        .filter(Subscription.project_id == project_id)
        .delete(synchronize_session=False)
    )

    db.delete(project)
    db.commit()
    return {
        "message": "Project deleted",
        "project_id": project_id,
        "licenses_removed": licenses_removed,
        "subscriptions_removed": subscriptions_removed,
    }


def delete_client(db: Session, client_id: int) -> dict:
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    payments_removed = (
        db.query(PaymentRequest)
        .filter(PaymentRequest.client_id == client_id)
        .delete(synchronize_session=False)
    )
    licenses_removed = (
        db.query(License).filter(License.client_id == client_id).delete(synchronize_session=False)
    )
    subscriptions_removed = (
        db.query(Subscription)
        .filter(Subscription.client_id == client_id)
        .delete(synchronize_session=False)
    )

    db.delete(client)
    db.commit()
    return {
        "message": "Client deleted",
        "client_id": client_id,
        "payments_removed": payments_removed,
        "licenses_removed": licenses_removed,
        "subscriptions_removed": subscriptions_removed,
    }
