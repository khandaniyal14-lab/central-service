from sqlalchemy import Column, Integer, String
from app.db import centralbase

class PaymentRequest(centralbase):
    __tablename__ = "payment_requests"

    id = Column(Integer, primary_key=True)
    client_id = Column(Integer)
    transaction_id = Column(String(255))
    status = Column(String(50), default="pending")