
from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.sql import func

from database import Base


class ContactEnquiry(Base):
    __tablename__ = "contact_enquiries"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)
    email = Column(String(150), nullable=False)
    phone = Column(String(20), nullable=False)

    business_name = Column(String(150), nullable=True)
    requirements = Column(Text, nullable=False)

    status = Column(String(20), default="Pending")

    created_at = Column(DateTime(timezone=True), server_default=func.now())
