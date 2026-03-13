from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List
from datetime import datetime
from models import UserRole, RequestPriority, RequestStatus, ActionType


# ── Auth ──────────────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: UserRole = UserRole.employee


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: UserRole
    is_active: bool

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# ── Request Types ─────────────────────────────────────────────────────────────
class RequestTypeOut(BaseModel):
    id: int
    name: str
    requires_approval: bool
    turnaround_days: int
    is_active: bool

    model_config = {"from_attributes": True}


class RequestTypeUpdate(BaseModel):
    requires_approval: Optional[bool] = None
    turnaround_days: Optional[int] = None
    is_active: Optional[bool] = None


# ── Requests ──────────────────────────────────────────────────────────────────
class RequestCreate(BaseModel):
    request_type_id: int
    short_description: str
    justification: str
    priority: RequestPriority
    requested_date: datetime


class RequestUpdate(BaseModel):
    short_description: Optional[str] = None
    justification: Optional[str] = None
    priority: Optional[RequestPriority] = None
    requested_date: Optional[datetime] = None


class CommentOut(BaseModel):
    id: int
    request_id: int
    author_id: int
    author_name: str
    content: str
    action_type: ActionType
    timestamp: datetime

    model_config = {"from_attributes": True}


class RequestOut(BaseModel):
    id: int
    request_number: str
    request_type_id: int
    request_type_name: str
    requester_id: int
    requester_name: str
    approver_id: Optional[int]
    approver_name: Optional[str]
    short_description: str
    justification: str
    priority: RequestPriority
    status: RequestStatus
    requested_date: datetime
    created_date: datetime
    target_resolution_date: datetime
    approved_date: Optional[datetime]
    fulfilled_date: Optional[datetime]
    closed_date: Optional[datetime]
    comments: List[CommentOut] = []

    model_config = {"from_attributes": True}


class RequestListItem(BaseModel):
    id: int
    request_number: str
    request_type_name: str
    requester_name: str
    short_description: str
    priority: RequestPriority
    status: RequestStatus
    created_date: datetime
    target_resolution_date: datetime

    model_config = {"from_attributes": True}


class ActionRequest(BaseModel):
    comment: str


# ── Agent ─────────────────────────────────────────────────────────────────────
class AgentMessage(BaseModel):
    text: str
    language: str = "en"


class AgentResponse(BaseModel):
    intent: str
    action: str
    message: str
    data: Optional[dict] = None
    route: Optional[str] = None
    prefill: Optional[dict] = None
