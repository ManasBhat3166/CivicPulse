from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class ConstituencyProfile(Base):
    __tablename__ = "constituency_profile"

    id: Mapped[int] = mapped_column(primary_key=True)

    leader_name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    constituency_name: Mapped[str] = mapped_column(
        String(150), nullable=False, unique=True
    )

    district: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    state: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        String(500), nullable=True
    )

    wards = relationship(
        "Ward",
        back_populates="constituency"
    )