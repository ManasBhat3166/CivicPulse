# CivicPulse

Constituency Operations Dashboard and Field Grievance REST API.

Developed for The Strelema Full Stack Developer assessment.

## Technology Stack

- React and TypeScript
- FastAPI
- PostgreSQL
- SQLAlchemy
- Tailwind CSS
- JWT and RBAC
- Pytest

## Project Structure

- frontend/ - React application
- backend/ - FastAPI application

## Data Disclaimer

Ward statistics and citizen grievance records used in this
assessment are synthetic demonstration data.

## Development Status

Project foundation and system connectivity implemented.

## Database Design

The application uses PostgreSQL with four normalized tables:

- constituency_profile
- wards
- users
- grievances

SQLAlchemy ORM is used for database operations.
Alembic is used for version-controlled schema migrations.

## Database Setup

From the backend directory, activate the virtual environment
and configure the environment variables using .env.example.

Create a PostgreSQL database named civicpulse_db.

Apply database migrations:

    alembic upgrade head

Populate synthetic demonstration data:

    python -m scripts.seed

The seed script can be executed repeatedly without creating
duplicate demonstration records.

## Demo Dataset

- 1 constituency profile
- 8 synthetic wards
- 3 demo user accounts
- 160 synthetic grievances

## User Roles

- ADMIN
- COORDINATOR
- VIEWER

## Data Integrity

The database enforces foreign keys, unique constraints,
mobile number validation and valid ward outreach counts.

Grievance request identifiers are unique per submitting user,
providing a database-level foundation for idempotent creation.

All citizen records and ward statistics are synthetic.