from sqlalchemy import (
    String,
    Integer,
    ForeignKey,
    CheckConstraint,
    UniqueConstraint
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Ward(Base):
    __tablename__ = "wards"

    __table_args__ = (
        UniqueConstraint(
            "constituency_id",
            "ward_code",
            name="uq_constituency_ward_code"
        ),
        CheckConstraint(
            "total_voters >= 0",
            name="ck_ward_voters"
        ),
        CheckConstraint(
            "total_booths >= 0",
            name="ck_ward_booths"
        ),
        CheckConstraint(
            "citizens_reached >= 0 "
            "AND citizens_reached <= total_voters",
            name="ck_ward_outreach"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    constituency_id: Mapped[int] = mapped_column(
        ForeignKey("constituency_profile.id"),
        nullable=False,
        index=True
    )

    ward_code: Mapped[str] = mapped_column(
        String(20), nullable=False
    )

    ward_name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    total_voters: Mapped[int] = mapped_column(
        Integer, nullable=False
    )

    total_booths: Mapped[int] = mapped_column(
        Integer, nullable=False
    )

    citizens_reached: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0
    )

    constituency = relationship(
        "ConstituencyProfile",
        back_populates="wards"
    )

    grievances = relationship(
        "Grievance",
        back_populates="ward"
    )