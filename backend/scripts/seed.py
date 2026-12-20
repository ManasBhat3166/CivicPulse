import random
import hashlib
import json

from datetime import datetime, timedelta, timezone
from uuid import uuid5, NAMESPACE_URL

from sqlalchemy import select, func

from app.core.config import settings
from app.core.database import SessionLocal
from app.core.security import hash_password

from app.models import (
    ConstituencyProfile,
    Ward,
    User,
    Grievance
)

from app.models.enums import (
    UserRole,
    GrievanceStatus,
    Sentiment,
    IssueCategory
)


WARD_DATA = [
    ("W01", "Demo Ward 01", 32000, 28, 25600),
    ("W02", "Demo Ward 02", 28500, 24, 19950),
    ("W03", "Demo Ward 03", 35000, 32, 29750),
    ("W04", "Demo Ward 04", 29000, 26, 17400),
    ("W05", "Demo Ward 05", 38000, 34, 30400),
    ("W06", "Demo Ward 06", 31000, 27, 21700),
    ("W07", "Demo Ward 07", 27000, 23, 16200),
    ("W08", "Demo Ward 08", 34000, 30, 30600),
]


USER_DATA = [
    (
        "Demo Administrator",
        "admin@civicpulse.example",
        UserRole.ADMIN
    ),
    (
        "Demo Field Coordinator",
        "coordinator@civicpulse.example",
        UserRole.COORDINATOR
    ),
    (
        "Demo Viewer",
        "viewer@civicpulse.example",
        UserRole.VIEWER
    ),
]


ISSUE_NOTES = {
    IssueCategory.WATER_SUPPLY:
        "Demo report of irregular water supply.",

    IssueCategory.ROAD_DAMAGE:
        "Demo report of damaged road surface.",

    IssueCategory.ELECTRICITY:
        "Demo report of frequent power interruption.",

    IssueCategory.SANITATION:
        "Demo request for waste collection.",

    IssueCategory.PUBLIC_HEALTH:
        "Demo request for public health services.",

    IssueCategory.PUBLIC_TRANSPORT:
        "Demo report of transport service issues.",

    IssueCategory.OTHER:
        "Demo request for civic assistance."
}


def seed():

    rng = random.Random(42)

    with SessionLocal() as db:

        try:

            # 1. Constituency profile

            profile = db.scalar(
                select(ConstituencyProfile).where(
                    ConstituencyProfile.constituency_name
                    == "Shivajinagar"
                )
            )

            if profile is None:

                profile = ConstituencyProfile(
                    leader_name="Siddharth Shirole",
                    constituency_name="Shivajinagar",
                    district="Pune",
                    state="Maharashtra",
                    description=(
                        "Constituency operations assessment "
                        "using synthetic demonstration data."
                    )
                )

                db.add(profile)
                db.flush()

            # 2. Ward records

            wards = []

            for code, name, voters, booths, reached in WARD_DATA:

                ward = db.scalar(
                    select(Ward).where(
                        Ward.constituency_id == profile.id,
                        Ward.ward_code == code
                    )
                )

                if ward is None:

                    ward = Ward(
                        constituency_id=profile.id,
                        ward_code=code,
                        ward_name=name,
                        total_voters=voters,
                        total_booths=booths,
                        citizens_reached=reached
                    )

                    db.add(ward)
                    db.flush()

                wards.append(ward)

            # 3. Demo users

            users = {}

            for name, email, role in USER_DATA:

                user = db.scalar(
                    select(User).where(
                        User.email == email
                    )
                )

                if user is None:

                    user = User(
                        name=name,
                        email=email,
                        password_hash=hash_password(
                            settings.DEMO_USER_PASSWORD
                        ),
                        role=role,
                        is_active=True
                    )

                    db.add(user)
                    db.flush()

                users[role] = user

            coordinator = users[UserRole.COORDINATOR]

            # 4. Synthetic grievances

            categories = list(IssueCategory)

            now = datetime.now(timezone.utc)

            inserted = 0

            for i in range(1, 161):

                request_id = str(
                    uuid5(
                        NAMESPACE_URL,
                        f"civicpulse-demo-grievance-{i}"
                    )
                )

                ward = rng.choice(wards)

                category = rng.choices(
                    categories,
                    weights=[25, 25, 15, 15, 8, 7, 5],
                    k=1
                )[0]

                sentiment = rng.choices(
                    list(Sentiment),
                    weights=[25, 35, 40],
                    k=1
                )[0]

                status = rng.choices(
                    list(GrievanceStatus),
                    weights=[35, 65],
                    k=1
                )[0]

                created_at = now - timedelta(
                    days=rng.randint(1, 60),
                    hours=rng.randint(0, 23)
                )

                resolved_at = None

                if status == GrievanceStatus.RESOLVED:
                    resolved_at = min(
                        created_at + timedelta(days=1),
                        now
                    )

                existing = db.scalar(
                    select(Grievance.id).where(
                        Grievance.created_by == coordinator.id,
                        Grievance.client_request_id == request_id
                    )
                )

                if existing is not None:
                    continue

                payload = {
                    "citizen_name": f"Demo Citizen {i:03d}",
                    "mobile": f"{i:010d}",
                    "ward_id": ward.id,
                    "issue_category": category.value,
                    "sentiment": sentiment.value,
                    "notes": ISSUE_NOTES[category]
                }

                request_hash = hashlib.sha256(
                    json.dumps(
                        payload,
                        sort_keys=True,
                        separators=(",", ":")
                    ).encode("utf-8")
                ).hexdigest()

                grievance = Grievance(
                    **payload,
                    status=status,
                    created_by=coordinator.id,
                    client_request_id=request_id,
                    request_hash=request_hash,
                    created_at=created_at,
                    updated_at=resolved_at or created_at,
                    resolved_at=resolved_at
                )

                db.add(grievance)
                inserted += 1

            db.commit()

            # 5. Verify record counts

            print("\nCivicPulse database seeding completed.")
            print("-" * 45)

            print(
                "Constituencies:",
                db.scalar(
                    select(func.count(ConstituencyProfile.id))
                )
            )

            print(
                "Wards:",
                db.scalar(
                    select(func.count(Ward.id))
                )
            )

            print(
                "Users:",
                db.scalar(
                    select(func.count(User.id))
                )
            )

            print(
                "Grievances:",
                db.scalar(
                    select(func.count(Grievance.id))
                )
            )

            print("New grievances inserted:", inserted)
            print("-" * 45)

        except Exception:
            db.rollback()
            raise


if __name__ == "__main__":
    seed()