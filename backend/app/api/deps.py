from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.security import decode_token
from app.models import User, UserRole

bearer = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db)
):
    if not credentials:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    subject = decode_token(credentials.credentials)

    if not subject:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    user = db.get(User, int(subject))

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User not found"
        )

    return user


def require_staff(user: User = Depends(get_current_user)):
    if user.role not in (UserRole.admin, UserRole.agent):
        raise HTTPException(
            status_code=403,
            detail="Agent or admin access required"
        )

    return user


def require_admin(user: User = Depends(get_current_user)):
    if user.role != UserRole.admin:
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )

    return user