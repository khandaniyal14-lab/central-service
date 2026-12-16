from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, validator
from sqlalchemy.orm import Session

from app.deps import get_db, require_admin, require_staff, verify_api_key
from app.models.license import License
from app.models.plan import Plan
from app.models.project import Project
from app.models.subscription import Subscription
from app.models.user import User
from app.services.delete_service import delete_license
from app.services.license_service import create_license
from app.services.trial_service import activate_lifetime, check_license, register_trial

router = APIRouter()


class TrialRegisterRequest(BaseModel):
    machine_id: str
    client_name: str | None = None


class LicenseCheckRequest(BaseModel):
    machine_id: str
    client_id: int | None = None


class LicenseActivateRequest(BaseModel):
    client_id: int
    machine_id: str


@router.post("/register-trial")
def register_trial_endpoint(
    data: TrialRegisterRequest,
    project: Project = Depends(verify_api_key),
    db: Session = Depends(get_db),
):
    """Start a 30-day trial for this project + machine (idempotent)."""
    return register_trial(
        db,
        project=project,
        machine_id=data.machine_id,
        client_name=data.client_name,
    )


@router.post("/check")
def check_license_endpoint(
    data: LicenseCheckRequest,
    project: Project = Depends(verify_api_key),
    db: Session = Depends(get_db),
):
    """Online allow/deny for any app using its project API key."""
    return check_license(
        db,
        project=project,
        machine_id=data.machine_id,
        client_id=data.client_id,
    )


@router.post("/activate")
def activate_license_endpoint(
    data: LicenseActivateRequest,
    project: Project = Depends(verify_api_key),
    db: Session = Depends(get_db),
):
    """Bind lifetime license to this machine (after payment approve)."""
    return activate_lifetime(
        db,
        project=project,
        client_id=data.client_id,
        machine_id=data.machine_id,
    )


@router.get("/generate/{client_id}")
def generate_license(
    client_id: int,
    _: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    license = db.query(License).filter(License.client_id == client_id).first()

    if not license:
        raise HTTPException(status_code=404, detail="License not found")

    return {
        "plan": license.plan,
        "features": license.features,
        "expires_at": license.expires_at.strftime("%Y-%m-%d %H:%M:%S"),
        "signature": license.signature,
        "project_id": license.project_id,
        "machine_id": license.machine_id,
        "client_id": license.client_id,
    }


class ClientLicenseCreate(BaseModel):
    client_id: int
    plan: str
    features: str
    expires_at: str  # frontend sends as string "MM/DD/YYYY"
    project_id: int | None = None
    machine_id: str | None = None

    @validator("expires_at")
    def validate_date(cls, v):
        try:
            datetime.strptime(v, "%m/%d/%Y")
            return v
        except ValueError:
            raise ValueError("expires_at must be in MM/DD/YYYY format")

    @validator("machine_id")
    def normalize_machine_id(cls, v):
        if v is None:
            return None
        v = v.strip()
        return v or None


@router.post("/create")
def create_client_license(
    data: ClientLicenseCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    expires_at_dt = datetime.strptime(data.expires_at, "%m/%d/%Y")

    if data.project_id is not None:
        project = db.query(Project).filter(Project.id == data.project_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

    license_data = create_license(
        data.plan,
        data.features,
        expires_at_dt,
    )

    license = License(
        client_id=data.client_id,
        project_id=data.project_id,
        machine_id=data.machine_id,
        plan=license_data["plan"],
        features=license_data["features"],
        expires_at=license_data["expires_at"],
        signature=license_data["signature"],
    )

    db.add(license)
    db.commit()
    db.refresh(license)

    return {
        "license_id": license.id,
        "client_id": license.client_id,
        "project_id": license.project_id,
        "machine_id": license.machine_id,
        "plan": license.plan,
        "features": license.features,
        "expires_at": license.expires_at.isoformat(),
        "signature": license.signature,
        "message": "License created",
    }


@router.get("/list")
def list_licenses(_: User = Depends(require_staff), db: Session = Depends(get_db)):
    licenses = db.query(License).all()
    return [
        {
            "id": license.id,
            "client_id": license.client_id,
            "project_id": license.project_id,
            "machine_id": license.machine_id,
            "plan": license.plan,
            "features": license.features,
            "expires_at": license.expires_at.strftime("%Y-%m-%d"),
            "signature": license.signature,
        }
        for license in licenses
    ]


@router.delete("/record/{license_id}")
def remove_license(
    license_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Delete a license row by license id (not client id)."""
    return delete_license(db, license_id)


@router.get("/{client_id}")
def get_license(
    client_id: int,
    _: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    sub = (
        db.query(Subscription)
        .filter(
            Subscription.client_id == client_id,
            Subscription.status == "active",
        )
        .first()
    )

    if not sub:
        return {"error": "No active subscription"}

    plan = db.query(Plan).filter(Plan.id == sub.plan_id).first()
    if not plan:
        return {"error": "Plan not found for subscription"}

    license_data = create_license(
        plan=plan.name,
        features=plan.features,
        expires_at=sub.expires_at,
    )
    license_data["project_id"] = sub.project_id
    license_data["machine_id"] = sub.machine_id
    license_data["client_id"] = client_id
    return license_data
