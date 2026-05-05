# routes/client.py

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db import SessionLocal
from app.models.client import Client
from pydantic import BaseModel
router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class ClientCreate(BaseModel):
    name: str
    email: str | None = None

@router.post("/create")
def create_client(data: ClientCreate, db: Session = Depends(get_db)):
    client = Client(name=data.name, email=data.email)
    db.add(client)
    db.commit()
    db.refresh(client)

    return {
        "client_id": client.id,
        "name": client.name
    }

@router.get("/list")
def list_clients(db: Session = Depends(get_db)):
    clients = db.query(Client).all()
    return [
        {
            "id": client.id,
            "name": client.name,
            "email": client.email
        }
        for client in clients
    ]