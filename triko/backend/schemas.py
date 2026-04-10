from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


# --- Auth / User ---

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: str
    role: str  # "commuter" or "driver"
    # Driver-specific fields
    toda_id: Optional[str] = None
    plate_number: Optional[str] = None
    license_number: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    phone: str
    role: str
    verification_status: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UserWithDriver(UserOut):
    driver_profile: Optional["DriverProfileOut"] = None


# --- Driver Profile ---

class DriverProfileOut(BaseModel):
    id: int
    toda_id: str
    plate_number: str
    license_number: str
    is_online: bool
    current_lat: Optional[float] = None
    current_lng: Optional[float] = None
    avg_rating: float
    total_trips: int
    total_ratings: int

    class Config:
        from_attributes = True


class GPSUpdate(BaseModel):
    lat: float
    lng: float


# --- Booking ---

class BookingCreate(BaseModel):
    pickup_lat: float
    pickup_lng: float
    pickup_address: Optional[str] = None
    destination_lat: float
    destination_lng: float
    destination_address: Optional[str] = None


class FareEstimate(BaseModel):
    pickup_lat: float
    pickup_lng: float
    destination_lat: float
    destination_lng: float


class FareEstimateResponse(BaseModel):
    distance_km: float
    fare: float


class BookingOut(BaseModel):
    id: int
    commuter_id: int
    driver_id: Optional[int] = None
    pickup_lat: float
    pickup_lng: float
    pickup_address: Optional[str] = None
    destination_lat: float
    destination_lng: float
    destination_address: Optional[str] = None
    distance_km: float
    fare: float
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class BookingWithDetails(BookingOut):
    commuter: Optional[UserOut] = None
    driver: Optional[UserWithDriver] = None


# --- Rating ---

class RatingCreate(BaseModel):
    booking_id: int
    score: int  # 1-5
    comment: Optional[str] = None


class RatingOut(BaseModel):
    id: int
    booking_id: int
    rater_id: int
    ratee_id: int
    score: int
    comment: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- Admin ---

class VerificationAction(BaseModel):
    user_id: int
    action: str  # "approve" or "reject"


class DashboardStats(BaseModel):
    total_commuters: int
    total_drivers: int
    pending_verifications: int
    active_trips: int
    completed_trips: int
    total_trips: int


# Resolve forward references
UserWithDriver.model_rebuild()
