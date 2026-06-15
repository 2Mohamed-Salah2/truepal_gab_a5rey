from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import Annotated

# Import local modules
from ..database import get_db
from ..dependencies import get_current_user # <-- Importing from the new file
from ..models import models
from ..schemas import schemas
from .. import security

router = APIRouter(
    tags=["Authentication"],
    prefix='/auth'
)

# --- SIGNUP ---
@router.post("/users/", response_model=schemas.UserRead, status_code=status.HTTP_201_CREATED)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    # 1. Check if email exists
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # 2. Check if username exists
    db_username = db.query(models.User).filter(models.User.username == user.username).first()
    if db_username:
        raise HTTPException(status_code=400, detail="Username already taken")

    # 3. Hash password and save
    hashed_pwd = security.get_password_hash(user.password)
    
    new_user = models.User(
        username=user.username,
        name=user.name,
        email=user.email,
        hashed_password=hashed_pwd,
        role=user.role.value if hasattr(user.role, "value") else user.role,
        date_of_birth=user.date_of_birth,
        countery=user.countery,
        city=user.city,
        gender=user.gender,
        is_active=True
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # 4. If the created user is a child, ensure they have a Wallet and initialize traits
    if new_user.role == "child":
        existing_wallet = db.query(models.Wallet).filter(models.Wallet.child_id == new_user.id).first()
        if not existing_wallet:
            wallet = models.Wallet(
                child_id=new_user.id,
                total_points=0,
                level=1,
                streak_days=0,
                last_activity_date=None
            )
            db.add(wallet)
            db.commit()

        # Initialize 5 core traits using TraitSystem
        from app.ai_services.trait_system import TraitSystem
        trait_system = TraitSystem(db)
        trait_system.get_or_initialize_traits(new_user.id)

    return new_user

# --- LOGIN ---
@router.post("/token", response_model=schemas.Token)
def login_for_access_token(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()], 
    db: Session = Depends(get_db)
):
    # 1. Find user by username or email
    user = db.query(models.User).filter(
        (models.User.username == form_data.username) | (models.User.email == form_data.username)
    ).first()
    
    # 2. Verify Password
    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # 3. Create Token
    access_token = security.create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

# --- PROFILE (Protected) ---
@router.get("/me", response_model=schemas.UserRead)
def read_users_me(current_user: Annotated[models.User, Depends(get_current_user)]):
    return current_user