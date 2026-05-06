import bcrypt
from fastapi import APIRouter, Depends, HTTPException
from app.db import SessionLocal
from app.models.user import User  
from sqlalchemy.orm import Session
from pydantic import BaseModel

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def create_default_admin(db: Session):
    """Create default admin user if it doesn't exist"""
    admin_user = db.query(User).filter(User.username == "Rehmat114").first()
    if not admin_user:
        hashed_password = bcrypt.hashpw("pakistanpro".encode('utf-8'), bcrypt.gensalt())
        admin = User(
            username="Rehmat114",
            password_hash=hashed_password.decode('utf-8'),  # DECODE to string
            role="admin"
        )
        db.add(admin)
        db.commit()
        print("Default admin user created: username=Rehmat114, password=pakistanpro")

@router.post("/create")
def create_user(username: str, password: str, db: Session = Depends(get_db)):
    hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
    
    user = User(
        username=username,
        password_hash=hashed.decode('utf-8'),  # DECODE to string
        role="operator"
    )
    
    db.add(user)
    db.commit()
    
    return {"message": "user created"}

class LoginRequest(BaseModel):
    username: str
    password: str

@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == data.username).first()
    
    if not user or not bcrypt.checkpw(
        data.password.encode('utf-8'), 
        user.password_hash.encode('utf-8')  # NOW this is correct - string → bytes
    ):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Access denied. Admin role required.")
    
    return {
        "username": user.username,
        "role": user.role
    }