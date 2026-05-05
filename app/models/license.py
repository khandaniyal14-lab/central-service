from sqlalchemy import Column, Integer, String, DateTime
from app.db import centralbase

class License(centralbase):
    __tablename__ = "licenses"

    id = Column(Integer, primary_key=True)
    client_id = Column(Integer)
    plan = Column(String(50))
    features = Column(String(500))
    expires_at = Column(DateTime)
    signature = Column(String(255))