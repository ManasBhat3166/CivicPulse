from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import GrievanceStatus, IssueCategory, Sentiment


class GrievanceCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    citizen_name: str = Field(min_length=2, max_length=150)
    mobile: str = Field(pattern=r"^[0-9]{10}$")
    ward_id: int = Field(gt=0, strict=True)
    issue_category: IssueCategory
    sentiment: Sentiment
    notes: str | None = Field(default=None, max_length=1000)
    client_request_id: UUID

    @field_validator("citizen_name", mode="before")
    @classmethod
    def strip_name(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("notes", mode="before")
    @classmethod
    def strip_notes(cls, value):
        return value.strip() or None if isinstance(value, str) else value


class StatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: GrievanceStatus


class GrievanceRead(BaseModel):
    id: int
    citizen_name: str
    mobile: str
    ward_id: int
    ward_name: str
    issue_category: IssueCategory
    sentiment: Sentiment
    notes: str | None
    status: GrievanceStatus
    created_at: datetime
    updated_at: datetime
    resolved_at: datetime | None


class GrievancePage(BaseModel):
    items: list[GrievanceRead]
    total: int
    page: int
    limit: int
    pages: int
