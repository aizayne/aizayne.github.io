import math
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import (
    User, UserRole, DriverProfile, Booking, BookingStatus, VerificationStatus
)
from schemas import BookingCreate, BookingOut, BookingWithDetails, FareEstimate, FareEstimateResponse
from auth import require_role
from fare import haversine_distance, calculate_fare
from firebase_rt import update_booking_status, clear_booking

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


def find_nearest_driver(
    db: Session,
    pickup_lat: float,
    pickup_lng: float,
    excluded_ids: list[int] | None = None,
) -> DriverProfile | None:
    """Find the nearest online, available, verified driver."""
    excluded = excluded_ids or []

    online_drivers = (
        db.query(DriverProfile)
        .join(User, DriverProfile.user_id == User.id)
        .filter(
            DriverProfile.is_online == True,
            DriverProfile.current_lat.isnot(None),
            DriverProfile.current_lng.isnot(None),
            User.verification_status == VerificationStatus.approved,
            User.is_active == True,
            User.id.notin_(excluded),
        )
        .all()
    )

    # Exclude drivers who have an active booking
    available_drivers = []
    for dp in online_drivers:
        active_booking = (
            db.query(Booking)
            .filter(
                Booking.driver_id == dp.user_id,
                Booking.status.in_([
                    BookingStatus.accepted,
                    BookingStatus.arrived,
                    BookingStatus.in_progress,
                ]),
            )
            .first()
        )
        if not active_booking:
            available_drivers.append(dp)

    if not available_drivers:
        return None

    # Find nearest by Euclidean distance (fine for small barangay)
    def distance(dp: DriverProfile) -> float:
        return math.sqrt(
            (dp.current_lat - pickup_lat) ** 2
            + (dp.current_lng - pickup_lng) ** 2
        )

    available_drivers.sort(key=distance)
    return available_drivers[0]


@router.post("/fare-estimate", response_model=FareEstimateResponse)
def fare_estimate(data: FareEstimate):
    dist = haversine_distance(
        data.pickup_lat, data.pickup_lng,
        data.destination_lat, data.destination_lng,
    )
    fare = calculate_fare(dist)
    return {"distance_km": round(dist, 2), "fare": fare}


@router.post("", response_model=BookingOut, status_code=201)
def create_booking(
    data: BookingCreate,
    current_user: User = Depends(require_role(UserRole.commuter)),
    db: Session = Depends(get_db),
):
    # Check if commuter already has an active booking
    active = (
        db.query(Booking)
        .filter(
            Booking.commuter_id == current_user.id,
            Booking.status.in_([
                BookingStatus.pending,
                BookingStatus.accepted,
                BookingStatus.arrived,
                BookingStatus.in_progress,
            ]),
        )
        .first()
    )
    if active:
        raise HTTPException(status_code=400, detail="You already have an active booking")

    dist = haversine_distance(
        data.pickup_lat, data.pickup_lng,
        data.destination_lat, data.destination_lng,
    )
    fare = calculate_fare(dist)

    # Find nearest driver
    nearest = find_nearest_driver(db, data.pickup_lat, data.pickup_lng)

    booking = Booking(
        commuter_id=current_user.id,
        driver_id=nearest.user_id if nearest else None,
        pickup_lat=data.pickup_lat,
        pickup_lng=data.pickup_lng,
        pickup_address=data.pickup_address,
        destination_lat=data.destination_lat,
        destination_lng=data.destination_lng,
        destination_address=data.destination_address,
        distance_km=round(dist, 2),
        fare=fare,
        status=BookingStatus.pending if nearest else BookingStatus.no_driver,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    # Push initial booking status to Firestore
    status_str = "pending" if nearest else "no_driver"
    update_booking_status(
        booking.id, status_str,
        driver_id=nearest.user_id if nearest else None,
        extra={"commuter_id": current_user.id}
    )
    return booking


@router.get("/active", response_model=BookingWithDetails)
def get_active_booking(
    current_user: User = Depends(require_role(UserRole.commuter)),
    db: Session = Depends(get_db),
):
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.commuter), joinedload(Booking.driver).joinedload(User.driver_profile))
        .filter(
            Booking.commuter_id == current_user.id,
            Booking.status.in_([
                BookingStatus.pending,
                BookingStatus.accepted,
                BookingStatus.arrived,
                BookingStatus.in_progress,
            ]),
        )
        .first()
    )
    if not booking:
        raise HTTPException(status_code=404, detail="No active booking")
    return booking


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(require_role(UserRole.commuter)),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.commuter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your booking")
    if booking.status not in (BookingStatus.pending, BookingStatus.accepted):
        raise HTTPException(status_code=400, detail="Cannot cancel at this stage")

    booking.status = BookingStatus.cancelled
    db.commit()
    db.refresh(booking)
    clear_booking(booking.id)
    return booking


@router.get("/history", response_model=list[BookingWithDetails])
def trip_history(
    current_user: User = Depends(require_role(UserRole.commuter)),
    db: Session = Depends(get_db),
):
    bookings = (
        db.query(Booking)
        .options(joinedload(Booking.driver).joinedload(User.driver_profile))
        .filter(
            Booking.commuter_id == current_user.id,
            Booking.status.in_([BookingStatus.completed, BookingStatus.cancelled]),
        )
        .order_by(Booking.created_at.desc())
        .all()
    )
    return bookings
