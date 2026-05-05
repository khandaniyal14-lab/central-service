from sqlalchemy import Column, Integer, String
from app.db import centralbase

class User(centralbase):
    __tablename__ = "users"

    username = Column(String(100), primary_key=True)
    password_hash = Column(String(255))
    role = Column(String(50))  # admin, operator, viewer