import enum
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, Text,
    ForeignKey, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class UserRole(str, enum.Enum):
    commuter = "commuter"
    driver = "driver"
    admin = "admin"


class VerificationStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class BookingStatus(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    arrived = "arrived"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"
    no_driver = "no_driver"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    role = Column(SAEnum(UserRole), nullable=False)
    verification_status = Column(
        SAEnum(VerificationStatus), default=VerificationStatus.pending
    )
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    driver_profile = relationship(
        "DriverProfile", back_populates="user", uselist=False
    )
    bookings_as_commuter = relationship(
        "Booking", back_populates="commuter", foreign_keys="Booking.commuter_id"
    )
    bookings_as_driver = relationship(
        "Booking", back_populates="driver", foreign_keys="Booking.driver_id"
    )
    ratings_given = relationship(
        "Rating", back_populates="rater", foreign_keys="Rating.rater_id"
    )
    ratings_received = relationship(
        "Rating", back_populates="ratee", foreign_keys="Rating.ratee_id"
    )


class DriverProfile(Base):
    __tablename__ = "driver_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    toda_id = Column(String, nullable=False)
    plate_number = Column(String, nullable=False)
    license_number = Column(String, nullable=False)
    is_online = Column(Boolean, default=False)
    current_lat = Column(Float, nullable=True)
    current_lng = Column(Float, nullable=True)
    avg_rating = Column(Float, default=0.0)
    total_trips = Column(Integer, default=0)
    total_ratings = Column(Integer, default=0)

    user = relationship("User", back_populates="driver_profile")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    commuter_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    driver_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    pickup_lat = Column(Float, nullable=False)
    pickup_lng = Column(Float, nullable=False)
    pickup_address = Column(String, nullable=True)
    destination_lat = Column(Float, nullable=False)
    destination_lng = Column(Float, nullable=False)
    destination_address = Column(String, nullable=True)
    distance_km = Column(Float, nullable=False)
    fare = Column(Float, nullable=False)
    status = Column(SAEnum(BookingStatus), default=BookingStatus.pending)
    declined_drivers = Column(Text, default="")  # comma-separated user IDs
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    commuter = relationship(
        "User", back_populates="bookings_as_commuter", foreign_keys=[commuter_id]
    )
    driver = relationship(
        "User", back_populates="bookings_as_driver", foreign_keys=[driver_id]
    )
    rating = relationship("Rating", back_populates="booking", uselist=False)


class Rating(Base):
    __tablename__ = "ratings"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"), unique=True, nullable=False)
    rater_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    ratee_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    score = Column(Integer, nullable=False)  # 1-5
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    booking = relationship("Booking", back_populates="rating")
    rater = relationship("User", back_populates="ratings_given", foreign_keys=[rater_id])
    ratee = relationship("User", back_populates="ratings_received", foreign_keys=[ratee_id])


class AdminLog(Base):
    __tablename__ = "admin_logs"

    id = Column(Integer, primary_key=True, index=True)
    admin_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action = Column(String, nullable=False)
    target_user_id = Column(Integer, nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    admin = relationship("User", foreign_keys=[admin_id])
