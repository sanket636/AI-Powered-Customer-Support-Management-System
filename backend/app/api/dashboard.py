from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import Ticket, User, UserRole, TicketStatus, TicketPriority
from app.api.deps import get_current_user

router = APIRouter(tags=["Dashboard & Analytics"])

@router.get("/dashboard/stats")
def dashboard_stats(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(Ticket)
    if user.role == UserRole.customer:
        query = query.filter(Ticket.customer_id == user.id)
    total = query.count()
    return {
        "total_tickets": total,
        "open_tickets": query.filter(Ticket.status == TicketStatus.open).count(),
        "in_progress_tickets": query.filter(Ticket.status == TicketStatus.in_progress).count(),
        "resolved_tickets": query.filter(Ticket.status == TicketStatus.resolved).count(),
        "critical_tickets": query.filter(Ticket.priority == TicketPriority.critical).count(),
    }

@router.get("/analytics/overview")
def analytics_overview(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(Ticket)
    if user.role == UserRole.customer:
        query = query.filter(Ticket.customer_id == user.id)
    rows = query.with_entities(Ticket.status, func.count(Ticket.id)).group_by(Ticket.status).all()
    return {"status_breakdown": [{"status": status.value, "count": count} for status, count in rows]}
