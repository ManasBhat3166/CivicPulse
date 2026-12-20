"""Integration tests: run only against a dedicated disposable PostgreSQL database."""
import os
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import app
from app.models import ConstituencyProfile, Grievance, User, Ward
from app.models.enums import UserRole

PASSWORD = "TestOnlyPassword!42"


@pytest.fixture(scope="session")
def test_engine():
    raw_url = os.environ.get("TEST_DATABASE_URL")
    if not raw_url:
        pytest.fail("Set TEST_DATABASE_URL to a dedicated civicpulse_test_db PostgreSQL database")
    url = make_url(raw_url)
    if url.get_backend_name() != "postgresql" or url.database != "civicpulse_test_db":
        pytest.fail("Refusing to run destructive integration setup outside civicpulse_test_db")
    engine = create_engine(url, pool_pre_ping=True)
    # Guard against accidental truncation of a non-test application database.
    with engine.begin() as conn:
        existing = conn.execute(text("SELECT current_database()")).scalar_one()
        if existing != "civicpulse_test_db":
            pytest.fail("Test database name mismatch")
    Base.metadata.create_all(engine)
    yield engine
    engine.dispose()


@pytest.fixture()
def setup(test_engine):
    Session = sessionmaker(bind=test_engine, autoflush=False)
    with Session.begin() as db:
        db.execute(text("TRUNCATE grievances, wards, users, constituency_profile RESTART IDENTITY CASCADE"))
        profile = ConstituencyProfile(
            leader_name="Test Leader", constituency_name="Test Constituency",
            district="Pune", state="Maharashtra",
        )
        db.add(profile)
        db.flush()
        db.add_all([
            Ward(constituency_id=profile.id, ward_code="T01", ward_name="Test Ward One",
                 total_voters=100, total_booths=2, citizens_reached=80),
            Ward(constituency_id=profile.id, ward_code="T02", ward_name="Test Ward Two",
                 total_voters=300, total_booths=3, citizens_reached=120),
        ])
        password_hash = hash_password(PASSWORD)
        db.add_all([
            User(name="Test Coordinator", email="coordinator@example.test",
                 password_hash=password_hash, role=UserRole.COORDINATOR),
            User(name="Test Viewer", email="viewer@example.test",
                 password_hash=password_hash, role=UserRole.VIEWER),
        ])

    def override_db():
        with Session() as db:
            yield db

    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as client:
        yield client, Session
    app.dependency_overrides.pop(get_db, None)


def auth(client, role="coordinator"):
    response = client.post("/api/auth/login", json={
        "email": f"{role}@example.test", "password": PASSWORD,
    })
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def payload(**changes):
    return {
        "citizen_name": "Test Citizen",
        "mobile": "0000001234",
        "ward_id": 1,
        "issue_category": "WATER_SUPPLY",
        "sentiment": "NEGATIVE",
        "notes": "Synthetic test issue",
        "client_request_id": str(uuid4()),
        **changes,
    }


def test_authentication(setup):
    client, _ = setup
    assert client.get("/api/constituency").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer invalid"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "coordinator@example.test", "password": "wrong"}).status_code == 401
    response = client.get("/api/auth/me", headers=auth(client))
    assert response.status_code == 200
    assert response.json()["role"] == "COORDINATOR"
    assert "password_hash" not in response.json()


def test_validation_and_missing_ward(setup):
    client, _ = setup
    headers = auth(client)
    for invalid in [payload(mobile="123"), payload(citizen_name="  "), payload(ward_id=0), payload(sentiment="BAD")]:
        assert client.post("/api/grievances", json=invalid, headers=headers).status_code == 400
    assert client.post("/api/grievances", json=payload(ward_id=9999), headers=headers).status_code == 404


def test_idempotent_replay_and_conflict(setup):
    client, Session = setup
    headers = auth(client)
    data = payload()
    first = client.post("/api/grievances", json=data, headers=headers)
    assert first.status_code == 201, first.text
    replay = client.post("/api/grievances", json=data, headers=headers)
    assert replay.status_code == 200, replay.text
    assert replay.json()["id"] == first.json()["id"]
    assert replay.headers["Idempotency-Replayed"] == "true"
    conflict = client.post("/api/grievances", json={**data, "notes": "Changed"}, headers=headers)
    assert conflict.status_code == 409
    with Session() as db:
        assert db.scalar(select(func.count(Grievance.id))) == 1


def test_concurrent_duplicate_requests(setup):
    client, Session = setup
    headers = auth(client)
    data = payload()

    def send():
        return client.post("/api/grievances", json=data, headers=headers)

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(lambda _: send(), range(2)))
    assert sorted(r.status_code for r in responses) == [200, 201], [r.text for r in responses]
    assert responses[0].json()["id"] == responses[1].json()["id"]
    with Session() as db:
        assert db.scalar(select(func.count(Grievance.id))) == 1


def test_rbac_and_status_update(setup):
    client, _ = setup
    writer, viewer = auth(client), auth(client, "viewer")
    created = client.post("/api/grievances", json=payload(), headers=writer)
    assert created.status_code == 201
    grievance_id = created.json()["id"]
    endpoint = f"/api/grievances/{grievance_id}/status"
    assert client.post("/api/grievances", json=payload(), headers=viewer).status_code == 403
    assert client.patch(endpoint, json={"status": "RESOLVED"}).status_code == 401
    assert client.patch(endpoint, json={"status": "RESOLVED"}, headers=viewer).status_code == 403
    resolved = client.patch(endpoint, json={"status": "RESOLVED"}, headers=writer)
    assert resolved.status_code == 200
    assert resolved.json()["resolved_at"] is not None
    reopened = client.patch(endpoint, json={"status": "PENDING"}, headers=writer)
    assert reopened.json()["status"] == "PENDING"
    assert reopened.json()["resolved_at"] is None
    assert client.patch("/api/grievances/9999/status", json={"status": "RESOLVED"}, headers=writer).status_code == 404


def test_search_filters_and_pagination(setup):
    client, _ = setup
    headers = auth(client)
    for fields in [
        {"citizen_name": "Alice Example", "ward_id": 1},
        {"citizen_name": "Bob Example", "ward_id": 2},
        {"citizen_name": "100% Demo", "ward_id": 1},
    ]:
        response = client.post("/api/grievances", json=payload(**fields), headers=headers)
        assert response.status_code == 201
    result = client.get("/api/grievances", params={"ward_id": 1, "status": "PENDING", "page": 1, "limit": 1}, headers=headers)
    assert result.json()["total"] == 2
    assert len(result.json()["items"]) == 1
    assert result.json()["pages"] == 2
    assert client.get("/api/grievances", params={"search": "alice"}, headers=headers).json()["total"] == 1
    assert client.get("/api/grievances", params={"search": "Ward Two"}, headers=headers).json()["total"] == 1
    assert client.get("/api/grievances", params={"search": "%"}, headers=headers).json()["total"] == 1
    assert client.get("/api/grievances", params={"page": 0}, headers=headers).status_code == 400


def test_database_analytics(setup):
    client, _ = setup
    headers = auth(client)
    first = client.post("/api/grievances", json=payload(ward_id=1), headers=headers).json()
    client.post("/api/grievances", json=payload(ward_id=2, sentiment="POSITIVE"), headers=headers)
    client.patch(f"/api/grievances/{first['id']}/status", json={"status": "RESOLVED"}, headers=headers)
    summary = client.get("/api/analytics", headers=headers).json()["summary"]
    assert summary["total_voters"] == 400
    assert summary["outreach_percentage"] == 50.0  # weighted, not mean of 80% and 40%
    assert summary["resolved"] == 1 and summary["pending"] == 1
    filtered = client.get("/api/analytics", params={"ward_id": 1}, headers=headers).json()
    assert filtered["summary"]["total_grievances"] == 1
    assert filtered["summary"]["resolution_rate"] == 100.0
    assert client.get("/api/constituency", headers=headers).json()["summary"]["total_grievances"] == 2
