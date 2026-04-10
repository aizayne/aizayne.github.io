from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import User, UserRole, DriverProfile, VerificationStatus
from schemas import UserRegister, UserLogin, TokenResponse, UserOut, UserWithDriver
from auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/api/users", tags=["users"])


@router.post("/register", response_model=UserOut, status_code=201)
def register(data: UserRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    if data.role not in ("commuter", "driver"):
        raise HTTPException(status_code=400, detail="Role must be 'commuter' or 'driver'")

    if data.role == "driver":
        if not all([data.toda_id, data.plate_number, data.license_number]):
            raise HTTPException(
                status_code=400,
                detail="Driver registration requires toda_id, plate_number, and license_number"
            )

    user = User(
        email=data.email,
        hashed_password=hash_password(data.password),
        full_name=data.full_name,
        phone=data.phone,
        role=UserRole(data.role),
        verification_status=VerificationStatus.pending,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    if data.role == "driver":
        driver_profile = DriverProfile(
            user_id=user.id,
            toda_id=data.toda_id,
            plate_number=data.plate_number,
            license_number=data.license_number,
        )
        db.add(driver_profile)
        db.commit()

    return user


@router.post("/login", response_model=TokenResponse)
def login(data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account deactivated")

    token = create_access_token(data={"sub": user.id, "role": user.role.value})
    return {"access_token": token}


@router.get("/me", response_model=UserWithDriver)
def get_profile(current_user: User = Depends(get_current_user)):
    return current_user
