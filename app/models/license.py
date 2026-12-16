from sqlalchemy import Column, DateTime, Integer, String

from app.db import centralbase


class License(centralbase):
    __tablename__ = "licenses"

    id = Column(Integer, primary_key=True)
    client_id = Column(Integer, index=True)
    project_id = Column(Integer, nullable=True, index=True)
    machine_id = Column(String(255), nullable=True, index=True)
    plan = Column(String(50))
    features = Column(String(500))
    expires_at = Column(DateTime)
    signature = Column(String(255))
