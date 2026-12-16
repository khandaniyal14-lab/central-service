# routes/client.py

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.deps import get_db, require_admin, require_staff
from app.models.client import Client
from app.models.user import User
from app.services.delete_service import delete_client

router = APIRouter()


class ClientCreate(BaseModel):
    name: str
    email: str | None = None


@router.post("/create")
def create_client(
    data: ClientCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    client = Client(name=data.name, email=data.email)
    db.add(client)
    db.commit()
    db.refresh(client)

    return {
        "client_id": client.id,
        "name": client.name,
    }


@router.get("/list")
def list_clients(_: User = Depends(require_staff), db: Session = Depends(get_db)):
    clients = db.query(Client).all()
    return [
        {
            "id": client.id,
            "name": client.name,
            "email": client.email,
        }
        for client in clients
    ]


@router.delete("/{client_id}")
def remove_client(
    client_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Delete client and related payments, licenses, and subscriptions."""
    return delete_client(db, client_id)