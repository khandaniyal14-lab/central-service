from sqlalchemy import Column, Integer, String, DateTime
from app.db import centralbase

class Subscription(centralbase):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True)
    client_id = Column(Integer)
    plan_id = Column(Integer)
    status = Column(String(50))  # active, canceled, past_due
    expires_at = Column(DateTime)