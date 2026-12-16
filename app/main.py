from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

# Import models before create_all so all tables are registered
from app.db import SessionLocal, centralbase, engine  # noqa: E402
from app.models import client as _client_model  # noqa: F401,E402
from app.models import license as _license_model  # noqa: F401,E402
from app.models import payment_request as _payment_model  # noqa: F401,E402
from app.models import plan as _plan_model  # noqa: F401,E402
from app.models import project as _project_model  # noqa: F401,E402
from app.models import subscription as _subscription_model  # noqa: F401,E402
from app.models import user as _user_model  # noqa: F401,E402
from app.deps import mask_api_key  # noqa: E402
from app.routes import admin, client, license, payment, plan, project, subscription, user  # noqa: E402
from app.routes.user import create_default_admin  # noqa: E402
from app.schema_migrate import migrate_day2_columns  # noqa: E402
from app.seed import seed_day1  # noqa: E402

app = FastAPI(title="Central Service")

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost:4174",
        "http://127.0.0.1:4174",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://central-service-frontend.onrender.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

centralbase.metadata.create_all(bind=engine)
migrate_day2_columns(engine)

# Default admin + Day 1 Hireline project / plans
_db = SessionLocal()
try:
    create_default_admin(_db)
    seed_day1(_db)
finally:
    _db.close()

app.include_router(user.router, prefix="/user")
app.include_router(admin.router)
app.include_router(subscription.router, prefix="/subscription")
app.include_router(license.router, prefix="/license")
app.include_router(payment.router, prefix="/payment")
app.include_router(plan.router, prefix="/plan")
app.include_router(project.router, prefix="/project")
app.include_router(client.router, prefix="/client")


@app.get("/health")
def health():
    """Smoke check: service up + Hireline seed + Day 2 columns."""
    from sqlalchemy import inspect

    db = SessionLocal()
    try:
        summary = seed_day1(db)
        # Never expose full API keys on public health
        if summary.get("project", {}).get("api_key"):
            summary = {
                **summary,
                "project": {
                    **summary["project"],
                    "api_key": mask_api_key(summary["project"]["api_key"]),
                },
            }
        inspector = inspect(engine)
        license_cols = {c["name"] for c in inspector.get_columns("licenses")}
        sub_cols = {c["name"] for c in inspector.get_columns("subscriptions")}
        return {
            "status": "ok",
            "service": "central-service",
            "day1": summary,
            "day2": {
                "licenses_has_project_id": "project_id" in license_cols,
                "licenses_has_machine_id": "machine_id" in license_cols,
                "subscriptions_has_project_id": "project_id" in sub_cols,
                "subscriptions_has_machine_id": "machine_id" in sub_cols,
            },
        }
    finally:
        db.close()
