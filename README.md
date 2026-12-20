# CivicPulse

Constituency operations dashboard and field grievance REST API for The Strelema practical assessment. The application demonstrates Shivajinagar constituency operations with synthetic ward and citizen data. It is an assessment prototype, not an official government service.

## Features

- JWT authentication and database-backed role authorization: ADMIN, COORDINATOR, VIEWER.
- Constituency dashboard with ward statistics, outreach and complaint resolution.
- Ward breakdown and filterable analytics with server-calculated aggregates.
- Server-side grievance search, ward/status filters, deterministic pagination and status updates.
- Strict input validation, duplicate-safe UUID requests, and atomic PostgreSQL uniqueness.
- Debounced/cancellable search, form draft recovery, and retry of an identical saved payload.
- Responsive React frontend and seven PostgreSQL-backed API integration tests.

## Architecture

React + TypeScript + Vite → FastAPI controllers → services → SQLAlchemy repositories/models → PostgreSQL.

Frontend uses TanStack Query for server state and cache invalidation, AuthContext for session state, Zod/React Hook Form on login, Zod on grievance form, and Recharts for reports. Backend uses SQLAlchemy ORM, Alembic, Argon2 password hashes and signed JWT access tokens.

## Local setup (Windows PowerShell)

Prerequisites: Python 3.10+, Node.js compatible with your installed Vite version, PostgreSQL, Git. Use two terminals from the repository root.

### Backend

Create a database called `civicpulse_db` in psql or pgAdmin.

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

If the existing project already has a working venv and .env, keep them instead of recreating or overwriting them. In .env set DATABASE_URL, a strong random JWT_SECRET_KEY, DEMO_USER_PASSWORD and CORS_ORIGINS. Generate the JWT secret with `python -c "import secrets; print(secrets.token_hex(32))"`. URL-encode special characters in your database password. Never commit .env.

```powershell
alembic upgrade head
python -m scripts.seed
uvicorn app.main:app --reload
```

Run the seed command twice to verify no duplicate entries. The script inserts missing demo records, not password resets or production migrations. If the demo users already exist, their original seeded password still applies.

API: http://localhost:8000/api/health ; Swagger: http://localhost:8000/docs

### Frontend

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Set VITE_API_BASE_URL=http://localhost:8000/api in frontend/.env. Keep the existing valid file if already configured. Use http://localhost:5173 (the default permitted origin).

```powershell
npm run build
npm run lint
```

## Demo accounts

Seeded accounts use the DEMO_USER_PASSWORD value supplied at the first seeding:

| Email | Role | Permissions |
|---|---|---|
| admin@civicpulse.example | ADMIN | Read and write |
| coordinator@civicpulse.example | COORDINATOR | Read and write |
| viewer@civicpulse.example | VIEWER | Read only |

The constituency/ward figures and names of citizens are fictional, generated for this exercise. No real citizen data should be used. Do not reuse the demo password elsewhere.

## API reference

All endpoints except login, root and health require Authorization: Bearer ACCESS_TOKEN.

| Method | Path | Purpose |
|---|---|---|
| POST | /api/auth/login | Authenticate and return JWT |
| GET | /api/auth/me | Current user (no password hash) |
| GET | /api/constituency | Leader, profile, KPIs, wards |
| GET | /api/analytics?ward_id=1 | Aggregates, outreach, status, sentiment, top ward issues |
| GET | /api/grievances?search=demo&ward_id=1&status=PENDING&page=1&limit=10 | Filtered paginated list |
| POST | /api/grievances | Register complaint (UUID client_request_id) |
| PATCH | /api/grievances/{id}/status | Set PENDING/RESOLVED (authorized roles only) |
| GET | /api/health | Service/database check |

Example creation payload (use a new UUID per new intended submission and the same UUID when retrying that submission):

```json
{
  "citizen_name": "Demo Example",
  "mobile": "0000001234",
  "ward_id": 1,
  "issue_category": "WATER_SUPPLY",
  "sentiment": "NEUTRAL",
  "notes": "Synthetic complaint",
  "client_request_id": "35dce67a-2ac9-4f3c-9ced-6c29795a6023"
}
```

Responses: 201 new record, 200 identical replay, 400 invalid input, 401 invalid/missing auth, 403 access denied, 404 nonexistent ward/grievance, 409 same key with changed content. A unique constraint on (created_by, client_request_id) plus PostgreSQL INSERT ... ON CONFLICT guarantees duplicate protection under concurrent retries. A SHA-256 fingerprint protects against reusing a key for different data. Duplicate intent is defined by the same user and request ID, not by matching a citizen name or phone number.

Outreach = SUM(reached) / SUM(voters) × 100. Resolution rate = resolved / total grievances × 100. Zero denominators produce zero.

## Integration tests

Create a **separate disposable database** called civicpulse_test_db using psql:

```sql
CREATE DATABASE civicpulse_test_db;
```

From backend with venv active:

```powershell
$env:TEST_DATABASE_URL = "postgresql+psycopg2://postgres:YOUR_PASSWORD@localhost:5432/civicpulse_test_db"
python -m pytest -q
```

The fixture explicitly refuses databases with other names and truncates only the dedicated test database's application tables between cases. Never point test setup at valuable data. Tests cover authentication, validation, idempotent replay and conflict, concurrent retries, RBAC/status, search/pagination and analytics. The test database uses SQLAlchemy metadata; actual migration verification is separate via Alembic.

## Demonstration and deployment

A 2–3-minute screen recording satisfies the assessment alternative to a live URL. Start both applications locally, then demonstrate dashboard data, ward filtering, duplicate-safe creation in Swagger, status changes and database-derived analytics.

For a public demo, deploy frontend using its frontend directory (build npm run build, output dist, VITE_API_BASE_URL=https://YOUR-BACKEND/api) and backend with backend as root (install python -m pip install -r requirements.txt; start uvicorn app.main:app --host 0.0.0.0 --port $PORT). Use a hosted PostgreSQL database. Configure backend environment variables from backend/.env.example, with CORS_ORIGINS matching the exact HTTPS frontend origin as a JSON list. Run alembic upgrade head and python -m scripts.seed against the demo database once. Verify health and login. Vercel SPA rewrites are included.

Hosting interfaces and prices can change; the screen recording route avoids needing public infrastructure or exposing shared demo credentials.

## Security and limitations

JWT access tokens are stored in sessionStorage for this assessment, not persisted across browser restarts; role and active account are checked from the database on each protected request. Production deployments should consider HttpOnly Secure cookies with appropriate CSRF protection, login throttling, HTTPS, secret rotation, detailed audit records and a PII retention policy. localStorage draft recovery stores submitted form fields and retry payload locally; drafts are scoped to the user ID and cleared after success or manual sign-out. Use only fictional information. Session expiry preserves a pending retry draft. A manually discarded uncertain request may create a duplicate if entered as a new intent; the interface warns before discarding. The form locks the payload during an uncertain retry.

The public deployment, if chosen, should be temporary and synthetic-only because shared demo accounts can modify records. No automated external messages are sent.
