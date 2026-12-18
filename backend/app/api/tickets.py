from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Ticket, TicketHistory, User, UserRole
from app.schemas import TicketCreate, TicketUpdate, TicketOut, AssignIn
from app.api.deps import get_current_user, require_staff, require_admin
from app.services.intelligence import analyze_ticket, generate_reply_suggestion
from app.services.notifications import manager
from app.worker import log_ticket_created


router = APIRouter(prefix="/tickets", tags=["Tickets"])


def can_view(ticket: Ticket, user: User):
    return (
        user.role in (UserRole.admin, UserRole.agent)
        or ticket.customer_id == user.id
    )


@router.post("", response_model=TicketOut, status_code=201)
async def create_ticket(
    payload: TicketCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    analysis = analyze_ticket(payload.title, payload.description)

    ticket = Ticket(
        title=payload.title,
        description=payload.description,
        category=analysis["category"],
        priority=analysis["priority"],
        sentiment=analysis["sentiment"],
        ai_summary=analysis["summary"],
        customer_id=user.id
    )

    db.add(ticket)
    db.flush()

    db.add(
        TicketHistory(
            ticket_id=ticket.id,
            actor_id=user.id,
            action="created",
            details="Ticket created"
        )
    )

    db.commit()
    db.refresh(ticket)

    try:
        log_ticket_created.delay(ticket.id)
    except Exception:
        pass

    await manager.broadcast({
        "type": "ticket_created",
        "ticket_id": ticket.id,
        "title": ticket.title
    })

    return ticket


@router.get("", response_model=list[TicketOut])
def list_tickets(
    status: str | None = None,
    q: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    query = db.query(Ticket).options(joinedload(Ticket.history))

    if user.role == UserRole.customer:
        query = query.filter(Ticket.customer_id == user.id)

    if status:
        query = query.filter(Ticket.status == status)

    if q:
        query = query.filter(Ticket.title.ilike(f"%{q}%"))

    return query.order_by(
        Ticket.created_at.desc()
    ).limit(100).all()


@router.get("/{ticket_id}", response_model=TicketOut)
def get_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    ticket = (
        db.query(Ticket)
        .options(joinedload(Ticket.history))
        .filter(Ticket.id == ticket_id)
        .first()
    )

    if not ticket or not can_view(ticket, user):
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    return ticket


# ADMIN ONLY: Update ticket
@router.patch("/{ticket_id}", response_model=TicketOut)
async def update_ticket(
    ticket_id: int,
    payload: TicketUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_admin)
):
    ticket = db.get(Ticket, ticket_id)

    if not ticket:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    changes = payload.model_dump(exclude_unset=True)

    if not changes:
        raise HTTPException(
            status_code=400,
            detail="No changes provided"
        )

    if any(value is None for value in changes.values()):
        raise HTTPException(
            status_code=422,
            detail="Ticket fields cannot be null"
        )

    for key, value in changes.items():
        setattr(ticket, key, value)

    db.add(
        TicketHistory(
            ticket_id=ticket.id,
            actor_id=user.id,
            action="updated",
            details=", ".join(changes.keys())
        )
    )

    db.commit()
    db.refresh(ticket)

    await manager.broadcast({
        "type": "ticket_updated",
        "ticket_id": ticket.id,
        "status": ticket.status.value
    })

    return ticket


@router.post("/{ticket_id}/assign", response_model=TicketOut)
def assign_ticket(
    ticket_id: int,
    payload: AssignIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff)
):
    ticket = db.get(Ticket, ticket_id)
    agent = db.get(User, payload.agent_id)

    if not ticket:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    if not agent or agent.role not in (
        UserRole.agent,
        UserRole.admin
    ):
        raise HTTPException(
            status_code=400,
            detail="Selected user is not an agent"
        )

    ticket.assigned_agent_id = agent.id

    db.add(
        TicketHistory(
            ticket_id=ticket.id,
            actor_id=user.id,
            action="assigned",
            details=f"Assigned to {agent.email}"
        )
    )

    db.commit()
    db.refresh(ticket)

    return ticket


@router.post("/{ticket_id}/suggest-reply")
async def suggest_reply(
    ticket_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff)
):
    ticket = db.get(Ticket, ticket_id)

    if not ticket:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    suggestion = await generate_reply_suggestion(
        ticket.title,
        ticket.description
    )

    return {
        "ticket_id": ticket.id,
        "suggested_reply": suggestion
    }