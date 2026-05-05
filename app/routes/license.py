from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db import SessionLocal
from app.models.license import License
from app.services.license_service import create_license
from app.models.subscription import Subscription
from app.models.plan import Plan
from fastapi import HTTPException
from datetime import datetime
from pydantic import BaseModel, validator



router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/generate/{client_id}")
def generate_license(client_id: int, db: Session = Depends(get_db)):

    license = db.query(License).filter(
        License.client_id == client_id
    ).first()

    if not license:
        raise HTTPException(status_code=404, detail="License not found")

    return {
        "plan": license.plan,
        "features": license.features,
        "expires_at": license.expires_at.strftime("%Y-%m-%d %H:%M:%S"),
        "signature": license.signature
    }

from datetime import datetime

class ClientLicenseCreate(BaseModel):
    client_id: int
    plan: str
    features: str
    expires_at: str  # frontend sends as string "MM/DD/YYYY"

    @validator("expires_at")
    def validate_date(cls, v):
        try:
            datetime.strptime(v, "%m/%d/%Y")
            return v
        except ValueError:
            raise ValueError("expires_at must be in MM/DD/YYYY format")

@router.post("/create")
def create_client_license(data: ClientLicenseCreate, db: Session = Depends(get_db)):

    # Convert string to datetime
    expires_at_dt = datetime.strptime(data.expires_at, "%m/%d/%Y")

    license_data = create_license(
        data.plan,
        data.features,
        expires_at_dt
    )

    license = License(
        client_id=data.client_id,
        plan=license_data["plan"],
        features=license_data["features"],
        expires_at=license_data["expires_at"],
        signature=license_data["signature"]
    )

    db.add(license)
    db.commit()
    db.refresh(license)

    return {
        "license_id": license.id,
        "client_id": license.client_id,
        "plan": license.plan,
        "features": license.features,
        "expires_at": license.expires_at.isoformat(),
        "signature": license.signature,
        "message": "License created"
    }


@router.get("/list")
def list_licenses(db: Session = Depends(get_db)):
    licenses = db.query(License).all()
    return [
        {
            "id": license.id,
            "client_id": license.client_id,
            "plan": license.plan,
            "features": license.features,
            "expires_at": license.expires_at.strftime("%Y-%m-%d"),
            "signature": license.signature
        }
        for license in licenses
    ]


@router.get("/{client_id}")
def get_license(client_id: int, db: Session = Depends(get_db)):

    sub = db.query(Subscription).filter(
        Subscription.client_id == client_id,
        Subscription.status == "active"
    ).first()

    if not sub:
        return {"error": "No active subscription"}

    plan = db.query(Plan).filter(Plan.id == sub.plan_id).first()

    license_data = create_license(
        plan=plan.name,
        features=plan.features,
        expires_at=sub.expires_at
    )

    return license_data
