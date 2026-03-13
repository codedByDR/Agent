from sqlalchemy import (
    Column, Integer, String, Boolean, ForeignKey,
    DateTime, Text, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import enum
from database import Base


class UserRole(str, enum.Enum):
    admin = "admin"
    approver = "approver"
    employee = "employee"


class RequestPriority(str, enum.Enum):
    low = "Low"
    medium = "Medium"
    high = "High"


class RequestStatus(str, enum.Enum):
    submitted = "Submitted"
    under_review = "Under Review"
    approved = "Approved"
    rejected = "Rejected"
    fulfilled = "Fulfilled"
    closed = "Closed"


class ActionType(str, enum.Enum):
    status_change = "status_change"
    comment = "comment"
    approval = "approval"
    rejection = "rejection"
    fulfillment = "fulfillment"
    closure = "closure"
    creation = "creation"
    edit = "edit"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=False)
    hashed_password = Column(String(256), nullable=False)
    role = Column(SAEnum(UserRole), default=UserRole.employee, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    requests = relationship("Request", back_populates="requester", foreign_keys="Request.requester_id")
    comments = relationship("Comment", back_populates="author")


class RequestType(Base):
    __tablename__ = "request_types"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    requires_approval = Column(Boolean, default=True)
    turnaround_days = Column(Integer, default=5)
    is_active = Column(Boolean, default=True)

    requests = relationship("Request", back_populates="request_type")


class Request(Base):
    __tablename__ = "requests"

    id = Column(Integer, primary_key=True, index=True)
    request_number = Column(String(20), unique=True, index=True, nullable=False)
    request_type_id = Column(Integer, ForeignKey("request_types.id"), nullable=False)
    requester_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    approver_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    short_description = Column(String(255), nullable=False)
    justification = Column(Text, nullable=False)
    priority = Column(SAEnum(RequestPriority), default=RequestPriority.medium, nullable=False)
    status = Column(SAEnum(RequestStatus), default=RequestStatus.submitted, nullable=False)

    requested_date = Column(DateTime(timezone=True), nullable=False)
    created_date = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    target_resolution_date = Column(DateTime(timezone=True), nullable=False)
    approved_date = Column(DateTime(timezone=True), nullable=True)
    fulfilled_date = Column(DateTime(timezone=True), nullable=True)
    closed_date = Column(DateTime(timezone=True), nullable=True)

    request_type = relationship("RequestType", back_populates="requests")
    requester = relationship("User", back_populates="requests", foreign_keys=[requester_id])
    approver = relationship("User", foreign_keys=[approver_id])
    comments = relationship("Comment", back_populates="request", order_by="Comment.timestamp")


class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("requests.id"), nullable=False)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)
    action_type = Column(SAEnum(ActionType), default=ActionType.comment, nullable=False)
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    request = relationship("Request", back_populates="comments")
    author = relationship("User", back_populates="comments")
