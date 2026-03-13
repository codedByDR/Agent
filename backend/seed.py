"""Seed default request types and demo users."""
from sqlalchemy.orm import Session
from auth import hash_password
import models


def seed_data(db: Session):
    # Request Types
    default_types = [
        {"name": "System Access Request", "requires_approval": True, "turnaround_days": 3},
        {"name": "Equipment Request", "requires_approval": True, "turnaround_days": 5},
        {"name": "Facility Request", "requires_approval": False, "turnaround_days": 2},
        {"name": "General Service Request", "requires_approval": False, "turnaround_days": 2},
    ]
    for rt in default_types:
        if not db.query(models.RequestType).filter_by(name=rt["name"]).first():
            db.add(models.RequestType(**rt))

    # Demo users
    demo_users = [
        {"name": "Admin User", "email": "admin@nila.com", "password": "admin123", "role": models.UserRole.admin},
        {"name": "Alex Approver", "email": "approver@nila.com", "password": "approver123", "role": models.UserRole.approver},
        {"name": "Emma Employee", "email": "employee@nila.com", "password": "employee123", "role": models.UserRole.employee},
    ]
    for u in demo_users:
        if not db.query(models.User).filter_by(email=u["email"]).first():
            db.add(models.User(
                name=u["name"],
                email=u["email"],
                hashed_password=hash_password(u["password"]),
                role=u["role"],
            ))

    db.commit()
