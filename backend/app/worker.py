from celery import Celery
from app.core.config import settings

celery_app = Celery("support_tasks", broker=settings.redis_url, backend=settings.redis_url)

@celery_app.task
def log_ticket_created(ticket_id: int):
    # Example background task. Replace with email/SMS delivery in an extended version.
    return {"ticket_id": ticket_id, "notification_status": "queued"}
