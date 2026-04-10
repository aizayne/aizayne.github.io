from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import (
    User, UserRole, DriverProfile, Booking, BookingStatus,
    Rating, VerificationStatus
)
from schemas import (
    GPSUpdate, BookingOut, BookingWithDetails, RatingCreate, RatingOut,
    DriverProfileOut
)
from auth import require_role
from routers.bookings import find_nearest_driver
from firebase_rt import update_driver_location, set_driver_offline, update_booking_status, clear_booking

router = APIRouter(prefix="/api/drivers", tags=["drivers"])


@router.post("/go-online", response_model=DriverProfileOut)
def go_online(
    location: GPSUpdate,
    current_user: User = Depends(require_role(UserRole.driver)),
    db: Session = Depends(get_db),
):
    dp = db.query(DriverProfile).filter(DriverProfile.user_id == current_user.id).first()
    if not dp:
        raise HTTPException(status_code=404, detail="Driver profile not found")
    dp.is_online = True
    dp.current_lat = location.lat
    dp.current_lng = location.lng
    db.commit()
    db.refresh(dp)
    update_driver_location(current_user.id, location.lat, location.lng, True)
    return dp


@router.post("/go-offline", response_model=DriverProfileOut)
def go_offline(
    current_user: User = Depends(require_role(UserRole.driver)),
    db: Session = Depends(get_db),
):
    dp = db.query(DriverProfile).filter(DriverProfile.user_id == current_user.id).first()
    if not dp:
        raise HTTPException(status_code=404, detail="Driver profile not found")
    dp.is_online = False
    db.commit()
    db.refresh(dp)
    set_driver_offline(current_user.id)
    return dp


@router.post("/update-location", response_model=DriverProfileOut)
def update_location(
    location: GPSUpdate,
    current_user: User = Depends(require_role(UserRole.driver)),
    db: Session = Depends(get_db),
):
    dp = db.query(DriverProfile).filter(DriverProfile.user_id == current_user.id).first()
    if not dp:
        raise HTTPException(status_code=404, detail="Driver profile not found")
    dp.current_lat = location.lat
    dp.current_lng = location.lng
    db.commit()
    db.refresh(dp)
    update_driver_location(current_user.id, location.lat, location.lng, dp.is_online)
    return dp


@router.get("/active-booking", response_model=BookingWithDetails)
def get_active_booking(
    current_user: User = Depends(require_role(UserRole.driver)),
    db: Session = Depends(get_db),
):
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.commuter))
        .filter(
            Booking.driver_id == current_user.id,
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


@router.post("/accept/{booking_id}", response_model=BookingOut)
def accept_booking(
    booking_id: int,
    current_user: User = Depends(require_role(UserRole.driver)),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.driver_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not assigned to you")
    if booking.status != BookingStatus.pending:
        raise HTTPException(status_code=400, detail="Booking is not pending")

    booking.status = BookingStatus.accepted
    db.commit()
    db.refresh(booking)
    update_booking_status(booking.id, "accepted", driver_id=current_user.id)
    return booking


@router.post("/decline/{booking_id}", response_model=BookingOut)
def decline_booking(
    booking_id: int,
    current_user: User = Depends(require_role(UserRole.driver)),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.driver_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not assigned to you")
    if booking.status != BookingStatus.pending:
        raise HTTPException(status_code=400, detail="Booking is not pending")

    # Track declined drivers
    declined = booking.declined_drivers or ""
    declined_ids = [int(x) for x in declined.split(",") if x]
    declined_ids.append(current_user.id)
    booking.declined_drivers = ",".join(str(x) for x in declined_ids)

    # Try to find next nearest driver
    next_driver = find_nearest_driver(
        db, booking.pickup_lat, booking.pickup_lng, excluded_ids=declined_ids
    )
    if next_driver:
        booking.driver_id = next_driver.user_id
        booking.status = BookingStatus.pending
    else:
        booking.driver_id = None
        booking.status = BookingStatus.no_driver

    db.commit()
    db.refresh(booking)
    if next_driver:
        update_booking_status(booking.id, "pending", driver_id=next_driver.user_id)
    else:
        update_booking_status(booking.id, "no_driver")
    return booking


@router.post("/arrived/{booking_id}", response_model=BookingOut)
def mark_arrived(
    booking_id: int,
    current_user: User = Depends(require_role(UserRole.driver)),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.driver_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not assigned to you")
    if booking.status != BookingStatus.accepted:
        raise HTTPException(status_code=400, detail="Must accept booking first")

    booking.status = BookingStatus.arrived
    db.commit()
    db.refresh(booking)
    update_booking_status(booking.id, "arrived", driver_id=current_user.id)
    return booking


@router.post("/start-trip/{booking_id}", response_model=BookingOut)
def start_trip(
    booking_id: int,
    current_user: User = Depends(require_role(UserRole.driver)),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.driver_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not assigned to you")
    if booking.status != BookingStatus.arrived:
        raise HTTPException(status_code=400, detail="Must arrive at pickup first")

    booking.status = BookingStatus.in_progress
    db.commit()
    db.refresh(booking)
    update_booking_status(booking.id, "in_progress", driver_id=current_user.id)
    return booking


@router.post("/complete-trip/{booking_id}", response_model=BookingOut)
def complete_trip(
    booking_id: int,
    current_user: User = Depends(require_role(UserRole.driver)),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.driver_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not assigned to you")
    if booking.status != BookingStatus.in_progress:
        raise HTTPException(status_code=400, detail="Trip must be in progress")

    booking.status = BookingStatus.completed

    # Update driver stats
    dp = db.query(DriverProfile).filter(DriverProfile.user_id == current_user.id).first()
    if dp:
        dp.total_trips += 1

    db.commit()
    db.refresh(booking)
    clear_booking(booking.id)
    return booking


@router.post("/rate", response_model=RatingOut)
def submit_rating(
    data: RatingCreate,
    current_user: User = Depends(require_role(UserRole.commuter)),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == data.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.commuter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your booking")
    if booking.status != BookingStatus.completed:
        raise HTTPException(status_code=400, detail="Can only rate completed trips")

    existing = db.query(Rating).filter(Rating.booking_id == data.booking_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already rated")

    if data.score < 1 or data.score > 5:
        raise HTTPException(status_code=400, detail="Score must be 1-5")

    rating = Rating(
        booking_id=data.booking_id,
        rater_id=current_user.id,
        ratee_id=booking.driver_id,
        score=data.score,
        comment=data.comment,
    )
    db.add(rating)

    # Update driver average rating
    dp = db.query(DriverProfile).filter(DriverProfile.user_id == booking.driver_id).first()
    if dp:
        dp.total_ratings += 1
        dp.avg_rating = round(
            ((dp.avg_rating * (dp.total_ratings - 1)) + data.score) / dp.total_ratings, 2
        )

    db.commit()
    db.refresh(rating)
    return rating


@router.get("/history", response_model=list[BookingWithDetails])
def driver_trip_history(
    current_user: User = Depends(require_role(UserRole.driver)),
    db: Session = Depends(get_db),
):
    bookings = (
        db.query(Booking)
        .options(joinedload(Booking.commuter))
        .filter(
            Booking.driver_id == current_user.id,
            Booking.status.in_([BookingStatus.completed, BookingStatus.cancelled]),
        )
        .order_by(Booking.created_at.desc())
        .all()
    )
    return bookings
