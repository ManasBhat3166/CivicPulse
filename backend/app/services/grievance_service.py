import hashlib
import json
from math import ceil

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import Grievance, User
from app.models.enums import GrievanceStatus
from app.repositories import grievance_repository as repo
from app.schemas.grievance import GrievanceCreate, GrievancePage, GrievanceRead


def serialize(g: Grievance) -> GrievanceRead:
    return GrievanceRead(
        id=g.id, citizen_name=g.citizen_name, mobile=g.mobile,
        ward_id=g.ward_id, ward_name=g.ward.ward_name,
        issue_category=g.issue_category, sentiment=g.sentiment, notes=g.notes,
        status=g.status, created_at=g.created_at,
        updated_at=g.updated_at, resolved_at=g.resolved_at,
    )


def create_grievance(db: Session, user: User, data: GrievanceCreate):
    payload = data.model_dump(mode="json", exclude={"client_request_id"})
    key = str(data.client_request_id)
    digest = hashlib.sha256(
        json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    ).hexdigest()

    def replay(existing):
        if existing.request_hash != digest:
            raise HTTPException(409, "Request ID already used for different grievance data")
        return serialize(existing), False

    existing = repo.get_by_request(db, user.id, key)
    if existing:
        return replay(existing)
    if not repo.get_ward(db, data.ward_id):
        raise HTTPException(404, "Ward not found")

    grievance_id = repo.insert_once(db, {
        **payload,
        "created_by": user.id,
        "client_request_id": key,
        "request_hash": digest,
        "status": GrievanceStatus.PENDING,
    })
    if grievance_id is None:
        # At READ COMMITTED, a fresh SELECT sees the winning committed row.
        existing = repo.get_by_request(db, user.id, key)
        if existing is None:
            db.rollback()
            raise HTTPException(409, "Concurrent request conflict; retry with the same ID")
        return replay(existing)

    db.commit()
    return serialize(repo.get_grievance(db, grievance_id)), True


def list_grievances(db, search, ward_id, status, page, limit):
    rows, total = repo.list_grievances(db, search, ward_id, status, page, limit)
    return GrievancePage(
        items=[serialize(row) for row in rows], total=total,
        page=page, limit=limit, pages=ceil(total / limit),
    )


def update_status(db, grievance_id: int, status: GrievanceStatus):
    grievance = repo.update_status(db, grievance_id, status)
    if grievance is None:
        raise HTTPException(404, "Grievance not found")
    return serialize(grievance)
