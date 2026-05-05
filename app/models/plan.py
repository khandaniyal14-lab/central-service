from sqlalchemy import Column, Integer, String
from app.db import centralbase

class Plan(centralbase):
    __tablename__ = "plans"

    id = Column(Integer, primary_key=True)
    name = Column(String(50))
    features = Column(String(255))
    price = Column(Integer)