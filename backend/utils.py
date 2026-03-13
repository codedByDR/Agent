from datetime import datetime, timedelta, timezone
from typing import Optional
from sqlalchemy.orm import Session
import models
from models import RequestPriority


PRIORITY_OFFSET = {
    RequestPriority.high: 1,
    RequestPriority.medium: 3,
    RequestPriority.low: 5,
}


def calculate_target_date(base_turnaround_days: int, priority: RequestPriority) -> datetime:
    offset = PRIORITY_OFFSET.get(priority, 3)
    total_days = base_turnaround_days + offset
    return datetime.now(timezone.utc) + timedelta(days=total_days)


def generate_request_number(db: Session) -> str:
    year = datetime.now(timezone.utc).year
    count = db.query(models.Request).filter(
        models.Request.request_number.like(f"REQ-{year}-%")
    ).count()
    return f"REQ-{year}-{str(count + 1).zfill(4)}"
