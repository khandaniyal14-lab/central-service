from sqlalchemy import Column, Integer, String
from app.db import centralbase

class Project(centralbase):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255))
    api_key = Column(String(255), unique=True, index=True) 