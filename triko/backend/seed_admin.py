"""
Seed script to create the first admin account.
Run: python seed_admin.py
"""
from database import SessionLocal, engine, Base
from models import User, UserRole, VerificationStatus
from auth import hash_password

# Create tables if they don't exist
Base.metadata.create_all(bind=engine)

ADMIN_EMAIL = "admin@triko.local"
ADMIN_PASSWORD = "admin123"
ADMIN_NAME = "TriKo Admin"
ADMIN_PHONE = "09000000000"

db = SessionLocal()

existing = db.query(User).filter(User.email == ADMIN_EMAIL).first()
if existing:
    print(f"Admin account already exists: {ADMIN_EMAIL}")
else:
    admin_user = User(
        email=ADMIN_EMAIL,
        hashed_password=hash_password(ADMIN_PASSWORD),
        full_name=ADMIN_NAME,
        phone=ADMIN_PHONE,
        role=UserRole.admin,
        verification_status=VerificationStatus.approved,
        is_active=True,
    )
    db.add(admin_user)
    db.commit()
    print(f"Admin account created: {ADMIN_EMAIL} / {ADMIN_PASSWORD}")

db.close()
