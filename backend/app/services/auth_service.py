from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.repositories.user_repository import get_user_by_email
from app.schemas.auth import LoginRequest, TokenResponse, UserResponse

# Equalize password verification work for unknown email addresses.
DUMMY_HASH = hash_password("unused-non-account-password")


def login(db: Session, data: LoginRequest) -> TokenResponse:
    user = get_user_by_email(db, data.email.strip().lower())
    valid = verify_password(data.password, user.password_hash if user else DUMMY_HASH)
    if not user or not user.is_active or not valid:
        raise HTTPException(
            401, "Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return TokenResponse(
        access_token=create_access_token(user.id),
        user=UserResponse.model_validate(user),
    )
