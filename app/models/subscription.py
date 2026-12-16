from sqlalchemy import Column, DateTime, Integer, String

from app.db import centralbase


class Subscription(centralbase):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True)
    client_id = Column(Integer, index=True)
    project_id = Column(Integer, nullable=True, index=True)
    machine_id = Column(String(255), nullable=True, index=True)
    plan_id = Column(Integer)
    status = Column(String(50))  # active, canceled, past_due
    expires_at = Column(DateTime)
