from datetime import datetime

from sqlalchemy import (
    String,
    Text,
    ForeignKey,
    DateTime,
    Enum,
    Index,
    UniqueConstraint,
    CheckConstraint,
    func
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    GrievanceStatus,
    Sentiment,
    IssueCategory
)


class Grievance(Base):
    __tablename__ = "grievances"

    __table_args__ = (
        UniqueConstraint(
            "created_by",
            "client_request_id",
            name="uq_grievance_user_request"
        ),
        CheckConstraint(
            "mobile ~ '^[0-9]{10}$'",
            name="ck_grievance_mobile"
        ),
        Index(
            "ix_grievance_ward_status",
            "ward_id",
            "status"
        ),
        Index(
            "ix_grievance_created_at",
            "created_at"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    citizen_name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    mobile: Mapped[str] = mapped_column(
        String(10), nullable=False
    )

    ward_id: Mapped[int] = mapped_column(
        ForeignKey("wards.id"),
        nullable=False
    )

    issue_category: Mapped[IssueCategory] = mapped_column(
        Enum(IssueCategory, name="issue_category"),
        nullable=False
    )

    sentiment: Mapped[Sentiment] = mapped_column(
        Enum(Sentiment, name="sentiment"),
        nullable=False
    )

    notes: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    status: Mapped[GrievanceStatus] = mapped_column(
        Enum(GrievanceStatus, name="grievance_status"),
        nullable=False,
        default=GrievanceStatus.PENDING
    )

    created_by: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False
    )

    client_request_id: Mapped[str] = mapped_column(
        String(36), nullable=False
    )

    request_hash: Mapped[str] = mapped_column(
        String(64), nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    resolved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    ward = relationship(
        "Ward",
        back_populates="grievances"
    )

    creator = relationship(
        "User",
        back_populates="grievances"
    )