from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db import SessionLocal
from app.models.project import Project
import secrets
from pydantic import BaseModel
def generate_api_key():
    return secrets.token_hex(32)

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class ProjectCreate(BaseModel):
    name: str

@router.post("/create")
def create_project(data: ProjectCreate, db: Session = Depends(get_db)):

    api_key = generate_api_key()

    project = Project(
        name=data.name,
        api_key=api_key
    )

    db.add(project)
    db.commit()
    db.refresh(project)

    return {
        "project_id": project.id,
        "name": project.name,
        "api_key": project.api_key
    }

@router.get("/list")
def list_projects(db: Session = Depends(get_db)):
    projects = db.query(Project).all()
    return [
        {
            "id": project.id,
            "name": project.name,
            "api_key": project.api_key
        }
        for project in projects
    ]