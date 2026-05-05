from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db import SessionLocal
from app.models.plan import Plan
from pydantic import BaseModel
router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()




class PlanCreate(BaseModel):
    name: str
    features: str
    price: int

@router.post("/create")
def create_plan(data: PlanCreate, db: Session = Depends(get_db)):
    plan = Plan(name=data.name, features=data.features, price=data.price)
    db.add(plan)
    db.commit()
    db.refresh(plan)  # optional if you want to return the ID

    return {
        "plan_id": plan.id,
        "name": plan.name,
        "price": plan.price
    }

