from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.deps import get_db, require_admin, require_staff
from app.models.plan import Plan
from app.models.user import User

router = APIRouter()


class PlanCreate(BaseModel):
    name: str
    features: str
    price: int


@router.post("/create")
def create_plan(
    data: PlanCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    plan = Plan(name=data.name, features=data.features, price=data.price)
    db.add(plan)
    db.commit()
    db.refresh(plan)

    return {
        "plan_id": plan.id,
        "name": plan.name,
        "price": plan.price,
    }


@router.get("/list")
def list_plans(_: User = Depends(require_staff), db: Session = Depends(get_db)):
    plans = db.query(Plan).all()
    return [
        {
            "id": plan.id,
            "name": plan.name,
            "features": plan.features,
            "price": plan.price,
        }
        for plan in plans
    ]
