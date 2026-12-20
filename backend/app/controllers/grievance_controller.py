from fastapi import APIRouter, Depends, Path, Query, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import can_write, current_user
from app.models import User
from app.models.enums import GrievanceStatus
from app.schemas.grievance import GrievanceCreate, GrievancePage, GrievanceRead, StatusUpdate
from app.services import grievance_service as service

router = APIRouter(prefix="/api/grievances", tags=["Grievances"])


@router.get("", response_model=GrievancePage)
def list_endpoint(
    search: str | None = Query(None, max_length=150),
    ward_id: int | None = Query(None, gt=0),
    status: GrievanceStatus | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    _user: User = Depends(current_user),
):
    return service.list_grievances(db, search, ward_id, status, page, limit)


@router.post("", response_model=GrievanceRead, status_code=201,
             responses={200: {"description": "Idempotent replay"}, 409: {"description": "Request ID conflict"}})
def create_endpoint(
    data: GrievanceCreate, response: Response,
    db: Session = Depends(get_db), user: User = Depends(can_write),
):
    grievance, created = service.create_grievance(db, user, data)
    if not created:
        response.status_code = 200
        response.headers["Idempotency-Replayed"] = "true"
    return grievance


@router.patch("/{grievance_id}/status", response_model=GrievanceRead)
def update_endpoint(
    data: StatusUpdate,
    grievance_id: int = Path(gt=0),
    db: Session = Depends(get_db),
    _user: User = Depends(can_write),
):
    return service.update_status(db, grievance_id, data.status)
