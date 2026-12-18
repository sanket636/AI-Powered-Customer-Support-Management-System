from datetime import datetime
from pydantic import BaseModel, EmailStr, ConfigDict, Field
from app.models import UserRole, TicketStatus, TicketPriority

class RegisterIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: UserRole
    model_config = ConfigDict(from_attributes=True)

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class TicketCreate(BaseModel):
    title: str = Field(min_length=4, max_length=180)
    description: str = Field(min_length=10, max_length=10000)
    category: str = Field(default="general", max_length=80)

class TicketUpdate(BaseModel):
    status: TicketStatus | None = None
    priority: TicketPriority | None = None
    category: str | None = None
    title: str | None = None
    description: str | None = None

class AssignIn(BaseModel):
    agent_id: int

class HistoryOut(BaseModel):
    id: int
    actor_id: int
    action: str
    details: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class TicketOut(BaseModel):
    id: int
    title: str
    description: str
    category: str
    priority: TicketPriority
    status: TicketStatus
    sentiment: str
    ai_summary: str
    customer_id: int
    assigned_agent_id: int | None
    created_at: datetime
    updated_at: datetime
    history: list[HistoryOut] = []
    model_config = ConfigDict(from_attributes=True)
