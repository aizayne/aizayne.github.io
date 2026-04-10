from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import (
    User, UserRole, DriverProfile, Booking, BookingStatus,
    VerificationStatus, AdminLog
)
from schemas import (
    UserOut, UserWithDriver, BookingWithDetails,
    VerificationAction, DashboardStats
)
from auth import require_role

router = APIRouter(prefix="/api/admin", tags=["admin"])


def log_action(db: Session, admin_id: int, action: str, target_user_id: int = None, details: str = None):
    entry = AdminLog(
        admin_id=admin_id,
        action=action,
        target_user_id=target_user_id,
        details=details,
    )
    db.add(entry)


@router.get("/dashboard", response_model=DashboardStats)
def dashboard_stats(
    current_user: User = Depends(require_role(UserRole.admin)),
    db: Session = Depends(get_db),
):
    total_commuters = db.query(User).filter(User.role == UserRole.commuter).count()
    total_drivers = db.query(User).filter(User.role == UserRole.driver).count()
    pending = db.query(User).filter(
        User.verification_status == VerificationStatus.pending
    ).count()
    active_trips = db.query(Booking).filter(
        Booking.status.in_([
            BookingStatus.pending, BookingStatus.accepted,
            BookingStatus.arrived, BookingStatus.in_progress,
        ])
    ).count()
    completed_trips = db.query(Booking).filter(
        Booking.status == BookingStatus.completed
    ).count()
    total_trips = db.query(Booking).count()

    return {
        "total_commuters": total_commuters,
        "total_drivers": total_drivers,
        "pending_verifications": pending,
        "active_trips": active_trips,
        "completed_trips": completed_trips,
        "total_trips": total_trips,
    }


@router.get("/verifications/pending", response_model=list[UserWithDriver])
def pending_verifications(
    current_user: User = Depends(require_role(UserRole.admin)),
    db: Session = Depends(get_db),
):
    users = (
        db.query(User)
        .options(joinedload(User.driver_profile))
        .filter(User.verification_status == VerificationStatus.pending)
        .order_by(User.created_at.asc())
        .all()
    )
    return users


@router.post("/verify")
def verify_user(
    data: VerificationAction,
    current_user: User = Depends(require_role(UserRole.admin)),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == data.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if data.action == "approve":
        user.verification_status = VerificationStatus.approved
    elif data.action == "reject":
        user.verification_status = VerificationStatus.rejected
    else:
        raise HTTPException(status_code=400, detail="Action must be 'approve' or 'reject'")

    log_action(db, current_user.id, f"verify_{data.action}", user.id, f"{user.role.value}: {user.full_name}")
    db.commit()
    return {"message": f"User {data.action}d successfully"}


@router.get("/users", response_model=list[UserWithDriver])
def list_all_users(
    current_user: User = Depends(require_role(UserRole.admin)),
    db: Session = Depends(get_db),
):
    users = (
        db.query(User)
        .options(joinedload(User.driver_profile))
        .filter(User.role != UserRole.admin)
        .order_by(User.created_at.desc())
        .all()
    )
    return users


@router.get("/drivers", response_model=list[UserWithDriver])
def list_all_drivers(
    current_user: User = Depends(require_role(UserRole.admin)),
    db: Session = Depends(get_db),
):
    drivers = (
        db.query(User)
        .options(joinedload(User.driver_profile))
        .filter(User.role == UserRole.driver)
        .order_by(User.created_at.desc())
        .all()
    )
    return drivers


@router.get("/trips/active", response_model=list[BookingWithDetails])
def active_trips(
    current_user: User = Depends(require_role(UserRole.admin)),
    db: Session = Depends(get_db),
):
    bookings = (
        db.query(Booking)
        .options(
            joinedload(Booking.commuter),
            joinedload(Booking.driver).joinedload(User.driver_profile),
        )
        .filter(
            Booking.status.in_([
                BookingStatus.pending, BookingStatus.accepted,
                BookingStatus.arrived, BookingStatus.in_progress,
            ])
        )
        .order_by(Booking.created_at.desc())
        .all()
    )
    return bookings


@router.get("/trips", response_model=list[BookingWithDetails])
def all_trips(
    current_user: User = Depends(require_role(UserRole.admin)),
    db: Session = Depends(get_db),
):
    bookings = (
        db.query(Booking)
        .options(
            joinedload(Booking.commuter),
            joinedload(Booking.driver).joinedload(User.driver_profile),
        )
        .order_by(Booking.created_at.desc())
        .all()
    )
    return bookings


@router.post("/deactivate/{user_id}")
def deactivate_user(
    user_id: int,
    current_user: User = Depends(require_role(UserRole.admin)),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role == UserRole.admin:
        raise HTTPException(status_code=400, detail="Cannot deactivate admin")

    user.is_active = not user.is_active
    status_str = "deactivated" if not user.is_active else "reactivated"
    log_action(db, current_user.id, status_str, user.id, user.full_name)
    db.commit()
    return {"message": f"User {status_str} successfully"}


@router.get("/logs")
def admin_logs(
    current_user: User = Depends(require_role(UserRole.admin)),
    db: Session = Depends(get_db),
):
    logs = (
        db.query(AdminLog)
        .order_by(AdminLog.created_at.desc())
        .limit(100)
        .all()
    )
    return [
        {
            "id": log.id,
            "admin_id": log.admin_id,
            "action": log.action,
            "target_user_id": log.target_user_id,
            "details": log.details,
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }
        for log in logs
    ]
