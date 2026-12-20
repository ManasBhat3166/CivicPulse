from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import ConstituencyProfile, Grievance, Ward
from app.models.enums import GrievanceStatus


def get_profile(db: Session):
    return db.scalar(select(ConstituencyProfile).order_by(ConstituencyProfile.id).limit(1))


def get_wards(db: Session, constituency_id: int, ward_id: int | None = None):
    statement = select(Ward).where(Ward.constituency_id == constituency_id)
    if ward_id is not None:
        statement = statement.where(Ward.id == ward_id)
    return db.scalars(statement.order_by(Ward.ward_code)).all()


def ward_counts(db: Session, ward_ids: list[int]):
    rows = db.execute(
        select(
            Grievance.ward_id,
            func.count(Grievance.id),
            func.count(Grievance.id).filter(Grievance.status == GrievanceStatus.RESOLVED),
        ).where(Grievance.ward_id.in_(ward_ids)).group_by(Grievance.ward_id)
    ).all()
    return {ward_id: (total, resolved) for ward_id, total, resolved in rows}


def sentiment_counts(db: Session, ward_ids: list[int]):
    return db.execute(
        select(Grievance.sentiment, func.count(Grievance.id))
        .where(Grievance.ward_id.in_(ward_ids)).group_by(Grievance.sentiment)
    ).all()


def category_counts(db: Session, ward_ids: list[int]):
    count = func.count(Grievance.id)
    return db.execute(
        select(Grievance.issue_category, count)
        .where(Grievance.ward_id.in_(ward_ids)).group_by(Grievance.issue_category)
        .order_by(count.desc(), Grievance.issue_category)
    ).all()


def top_ward_issues(db: Session, ward_ids: list[int]):
    count = func.count(Grievance.id)
    return db.execute(
        select(Ward.ward_name, Grievance.issue_category, count)
        .join(Ward, Grievance.ward_id == Ward.id)
        .where(Grievance.ward_id.in_(ward_ids))
        .group_by(Ward.ward_name, Grievance.issue_category)
        .order_by(count.desc(), Ward.ward_name, Grievance.issue_category).limit(10)
    ).all()
