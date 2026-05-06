from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db import centralbase, engine
from app.routes import license
from app.routes import plan
from app.routes import subscription
from app.routes import  payment
from app.routes import project
from app.routes import client
from app.routes import user
from dotenv import load_dotenv

load_dotenv()
app = FastAPI(title="Central Service")

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4173",
        "http://localhost:3000",
        "https://central-service-frontend.onrender.com",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

centralbase.metadata.create_all(bind=engine)

# Create default admin user on startup
from app.routes.user import create_default_admin
from app.db import SessionLocal
db = SessionLocal()
try:
    create_default_admin(db)
finally:
    db.close()

app.include_router(user.router, prefix="/user")
app.include_router(subscription.router, prefix="/subscription")
app.include_router(license.router, prefix="/license")
app.include_router(payment.router, prefix="/payment")
app.include_router(plan.router, prefix="/plan")
app.include_router(project.router, prefix="/project")
app.include_router(client.router, prefix="/client")