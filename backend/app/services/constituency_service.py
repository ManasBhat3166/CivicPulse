from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.enums import Sentiment
from app.repositories import constituency_repository as repo


def percentage(numerator: int, denominator: int) -> float:
    return round(numerator * 100 / denominator, 2) if denominator else 0.0


def get_scope(db: Session, ward_id: int | None = None):
    profile = repo.get_profile(db)
    if profile is None:
        raise HTTPException(404, "Constituency not found; run the seed script")
    wards = repo.get_wards(db, profile.id, ward_id)
    if ward_id is not None and not wards:
        raise HTTPException(404, "Ward not found")
    counts = repo.ward_counts(db, [w.id for w in wards])
    return profile, wards, counts


def summaries(wards, counts):
    voters = sum(w.total_voters for w in wards)
    reached = sum(w.citizens_reached for w in wards)
    total = sum(counts.get(w.id, (0, 0))[0] for w in wards)
    resolved = sum(counts.get(w.id, (0, 0))[1] for w in wards)
    return {
        "total_wards": len(wards), "total_voters": voters,
        "total_booths": sum(w.total_booths for w in wards),
        "citizens_reached": reached, "outreach_percentage": percentage(reached, voters),
        "total_grievances": total, "resolved": resolved, "pending": total - resolved,
        "resolution_rate": percentage(resolved, total),
    }


def ward_summary(w, counts):
    total, resolved = counts.get(w.id, (0, 0))
    return {
        "id": w.id, "ward_code": w.ward_code, "ward_name": w.ward_name,
        "total_voters": w.total_voters, "total_booths": w.total_booths,
        "citizens_reached": w.citizens_reached,
        "outreach_percentage": percentage(w.citizens_reached, w.total_voters),
        "total_grievances": total, "resolved": resolved, "pending": total - resolved,
        "resolution_rate": percentage(resolved, total),
    }


def constituency(db: Session):
    profile, wards, counts = get_scope(db)
    return {
        "profile": {
            "id": profile.id, "leader_name": profile.leader_name,
            "constituency_name": profile.constituency_name,
            "district": profile.district, "state": profile.state,
            "description": profile.description,
        },
        "summary": summaries(wards, counts),
        "wards": [ward_summary(w, counts) for w in wards],
    }


def analytics(db: Session, ward_id: int | None = None):
    _, wards, counts = get_scope(db, ward_id)
    ward_ids = [w.id for w in wards]
    summary = summaries(wards, counts)
    total = summary["total_grievances"]
    sentiment = dict(repo.sentiment_counts(db, ward_ids))
    return {
        "ward_id": ward_id,
        "summary": summary,
        "status_breakdown": [
            {"status": "RESOLVED", "count": summary["resolved"], "percentage": summary["resolution_rate"]},
            {"status": "PENDING", "count": summary["pending"], "percentage": percentage(summary["pending"], total)},
        ],
        "sentiment_breakdown": [
            {"sentiment": s.value, "count": sentiment.get(s, 0),
             "percentage": percentage(sentiment.get(s, 0), total)}
            for s in Sentiment
        ],
        "issue_breakdown": [
            {"category": category.value, "count": count}
            for category, count in repo.category_counts(db, ward_ids)
        ],
        "top_ward_issues": [
            {"ward_name": ward, "category": category.value, "count": count}
            for ward, category, count in repo.top_ward_issues(db, ward_ids)
        ],
        "wards": [ward_summary(w, counts) for w in wards],
    }
