from datetime import datetime, timezone

from sqlalchemy import func, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, joinedload

from app.models import Grievance, Ward
from app.models.enums import GrievanceStatus


def get_ward(db: Session, ward_id: int) -> Ward | None:
    return db.get(Ward, ward_id)


def get_grievance(db: Session, grievance_id: int) -> Grievance | None:
    return db.scalar(
        select(Grievance).options(joinedload(Grievance.ward))
        .where(Grievance.id == grievance_id)
    )


def get_by_request(db: Session, user_id: int, request_id: str) -> Grievance | None:
    return db.scalar(
        select(Grievance).options(joinedload(Grievance.ward))
        .where(
            Grievance.created_by == user_id,
            Grievance.client_request_id == request_id,
        )
    )


def insert_once(db: Session, values: dict) -> int | None:
    # PostgreSQL arbitrates concurrent inserts using the existing unique constraint.
    statement = (
        insert(Grievance).values(**values)
        .on_conflict_do_nothing(constraint="uq_grievance_user_request")
        .returning(Grievance.id)
    )
    return db.scalar(statement)


def list_grievances(
    db: Session, search: str | None, ward_id: int | None,
    status: GrievanceStatus | None, page: int, limit: int,
):
    filters = []
    if search and search.strip():
        term = search.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        pattern = f"%{term}%"
        filters.append(or_(
            Grievance.citizen_name.ilike(pattern, escape="\\"),
            Ward.ward_name.ilike(pattern, escape="\\"),
            Ward.ward_code.ilike(pattern, escape="\\"),
        ))
    if ward_id is not None:
        filters.append(Grievance.ward_id == ward_id)
    if status is not None:
        filters.append(Grievance.status == status)
    total = db.scalar(
        select(func.count(Grievance.id)).join(Ward).where(*filters)
    ) or 0
    rows = db.scalars(
        select(Grievance).join(Ward).options(joinedload(Grievance.ward))
        .where(*filters)
        .order_by(Grievance.created_at.desc(), Grievance.id.desc())
        .offset((page - 1) * limit).limit(limit)
    ).all()
    return rows, total


def update_status(db: Session, grievance_id: int, status: GrievanceStatus):
    grievance = db.scalar(
        select(Grievance).where(Grievance.id == grievance_id).with_for_update()
    )
    if grievance is None:
        return None
    if grievance.status != status:
        grievance.status = status
        grievance.resolved_at = (
            datetime.now(timezone.utc) if status == GrievanceStatus.RESOLVED else None
        )
    db.commit()
    return get_grievance(db, grievance_id)
