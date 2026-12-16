import bcrypt
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.jwt import create_token
from app.deps import get_db, require_admin
from app.models.user import User

router = APIRouter()


def create_default_admin(db: Session):
    """Create default admin user if it doesn't exist"""
    admin_user = db.query(User).filter(User.username == "Rehmat114").first()
    if not admin_user:
        hashed_password = bcrypt.hashpw("pakistanpro".encode("utf-8"), bcrypt.gensalt())
        admin = User(
            username="Rehmat114",
            password_hash=hashed_password.decode("utf-8"),
            role="admin",
        )
        db.add(admin)
        db.commit()
        print("Default admin user created: username=Rehmat114, password=pakistanpro")


class CreateUserRequest(BaseModel):
    username: str
    password: str
    role: str = "operator"


@router.post("/create")
def create_user(
    data: CreateUserRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    role = (data.role or "operator").strip().lower()
    if role not in ("admin", "operator", "viewer"):
        raise HTTPException(status_code=400, detail="role must be admin, operator, or viewer")

    existing = db.query(User).filter(User.username == data.username).first()
    if existing:
        raise HTTPException(status_code=409, detail="Username already exists")

    hashed = bcrypt.hashpw(data.password.encode("utf-8"), bcrypt.gensalt())
    user = User(
        username=data.username,
        password_hash=hashed.decode("utf-8"),
        role=role,
    )
    db.add(user)
    db.commit()
    return {"message": "user created", "username": user.username, "role": user.role}


class LoginRequest(BaseModel):
    username: str
    password: str


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == data.username).first()

    if not user or not bcrypt.checkpw(
        data.password.encode("utf-8"),
        user.password_hash.encode("utf-8"),
    ):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if user.role not in ("admin", "operator", "viewer"):
        raise HTTPException(status_code=403, detail="Access denied")

    token = create_token(username=user.username, role=user.role)
    return {
        "username": user.username,
        "role": user.role,
        "access_token": token,
        "token_type": "bearer",
    }
