from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.controllers import auth_controller, constituency_controller, grievance_controller

app = FastAPI(
    title=settings.APP_NAME, version=settings.APP_VERSION,
    description="Constituency Operations Dashboard and Field Grievance REST API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
    expose_headers=["Idempotency-Replayed"],
)


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=400, content={
        "detail": "Invalid request",
        "errors": [
            {"field": ".".join(str(part) for part in error["loc"]), "message": error["msg"]}
            for error in exc.errors()
        ],
    })


@app.get("/")
def root():
    return {"message": "Welcome to CivicPulse API", "version": settings.APP_VERSION}


@app.get("/api/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "healthy", "database": "connected", "service": settings.APP_NAME}
    except SQLAlchemyError:
        raise HTTPException(503, "Database unavailable")


app.include_router(auth_controller.router)
app.include_router(constituency_controller.router)
app.include_router(grievance_controller.router)
