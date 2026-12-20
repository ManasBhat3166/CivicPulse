from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import current_user
from app.models import User
from app.services import constituency_service as service

router = APIRouter(prefix="/api", tags=["Constituency and analytics"])


@router.get("/constituency")
def constituency_endpoint(db: Session = Depends(get_db), _user: User = Depends(current_user)):
    return service.constituency(db)


@router.get("/analytics")
def analytics_endpoint(
    ward_id: int | None = Query(None, gt=0),
    db: Session = Depends(get_db), _user: User = Depends(current_user),
):
    return service.analytics(db, ward_id)
