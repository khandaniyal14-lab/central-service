# models/client.py
from sqlalchemy import Column, Integer, String
from app.db import centralbase

class Client(centralbase):
    __tablename__ = "clients"

    id = Column(Integer, primary_key=True)
    name = Column(String(255))
    email = Column(String(255), nullable=True)