"""
Firebase Firestore integration for real-time features:
- Driver GPS position updates
- Booking status changes
- Driver online/offline status

Requires firebase-key.json service account credentials in backend/.
"""
import os
import firebase_admin
from firebase_admin import credentials, firestore

_db = None


def get_firestore():
    """Get Firestore client, initializing Firebase app if needed."""
    global _db
    if _db is not None:
        return _db

    cred_path = os.getenv("FIREBASE_CREDENTIALS", "firebase-key.json")
    if not os.path.exists(cred_path):
        return None  # Graceful fallback — Firestore features disabled

    if not firebase_admin._apps:
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred)

    _db = firestore.client()
    return _db


def update_driver_location(driver_id: int, lat: float, lng: float, is_online: bool):
    """Write driver GPS + online status to Firestore for real-time tracking."""
    db = get_firestore()
    if not db:
        return
    db.collection("drivers").document(str(driver_id)).set({
        "lat": lat,
        "lng": lng,
        "is_online": is_online,
        "updated_at": firestore.SERVER_TIMESTAMP,
    }, merge=True)


def set_driver_offline(driver_id: int):
    """Mark driver offline in Firestore."""
    db = get_firestore()
    if not db:
        return
    db.collection("drivers").document(str(driver_id)).set({
        "is_online": False,
        "updated_at": firestore.SERVER_TIMESTAMP,
    }, merge=True)


def update_booking_status(booking_id: int, status: str, driver_id: int = None, extra: dict = None):
    """Write booking status change to Firestore for real-time push to commuter."""
    db = get_firestore()
    if not db:
        return
    data = {
        "status": status,
        "updated_at": firestore.SERVER_TIMESTAMP,
    }
    if driver_id is not None:
        data["driver_id"] = driver_id
    if extra:
        data.update(extra)
    db.collection("bookings").document(str(booking_id)).set(data, merge=True)


def clear_booking(booking_id: int):
    """Remove completed/cancelled booking from Firestore."""
    db = get_firestore()
    if not db:
        return
    db.collection("bookings").document(str(booking_id)).delete()
