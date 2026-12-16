import secrets

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.deps import get_db, mask_api_key, require_admin, require_staff
from app.models.project import Project
from app.models.user import User
from app.services.delete_service import delete_project


def generate_api_key():
    return secrets.token_hex(32)


router = APIRouter()


class ProjectCreate(BaseModel):
    name: str


@router.post("/create")
def create_project(
    data: ProjectCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    api_key = generate_api_key()

    project = Project(
        name=data.name,
        api_key=api_key,
    )

    db.add(project)
    db.commit()
    db.refresh(project)

    return {
        "project_id": project.id,
        "name": project.name,
        "api_key": project.api_key,
    }


@router.get("/list")
def list_projects(_: User = Depends(require_staff), db: Session = Depends(get_db)):
    projects = db.query(Project).all()
    return [
        {
            "id": project.id,
            "name": project.name,
            "api_key_masked": mask_api_key(project.api_key),
        }
        for project in projects
    ]


@router.delete("/{project_id}")
def remove_project(
    project_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Delete project and licenses/subscriptions tied to that project_id."""
    return delete_project(db, project_id)