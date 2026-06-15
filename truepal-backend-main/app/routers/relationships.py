from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..dependencies import get_current_user
from ..models import models
from ..schemas import schemas

router = APIRouter(prefix="/relationships", tags=["Relationships"])

@router.post("/request", status_code=201)
def send_connection_request(
    request_data: schemas.ParentChildRequestCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Parent enters Child's email -> System sends request.
    """
    if current_user.role != "parent":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only parents can send requests")

    # 1. Find Child by Email
    child = db.query(models.User).filter(models.User.email == request_data.child_email).first()
    if not child:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Child email not found")
    if child.role != "child":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User is not a child")

    # 2. Check if already linked
    existing_link = db.query(models.ParentChildLink).filter_by(
        parent_id=current_user.id, child_id=child.id
    ).first()
    if existing_link:
        raise HTTPException(status_code=400, detail="Already linked to this child")

    # 3. Create Request
    new_request = models.ParentChildRequest(
        parent_id=current_user.id,
        child_id=child.id,
        status="pending"
    )
    db.add(new_request)
    db.commit()
    return {"message": "Request sent to child"}

@router.get("/pending-requests", response_model=List[schemas.ParentChildRequestRead])
def get_pending_requests(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if current_user.role != "child":
        raise HTTPException(status_code=403, detail="Not a child")
        
    return db.query(models.ParentChildRequest).filter(
        models.ParentChildRequest.child_id == current_user.id,
        models.ParentChildRequest.status == "pending"
    ).all()

@router.get("/my-children", response_model=List[schemas.UserRead])
def get_my_children(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if current_user.role != "parent":
        raise HTTPException(status_code=403, detail="Not a parent")

    # Join User table with Link table to find connected children
    children = db.query(models.User).join(
        models.ParentChildLink, 
        models.ParentChildLink.child_id == models.User.id
    ).filter(
        models.ParentChildLink.parent_id == current_user.id
    ).all()
    
    return children

@router.post("/approve/{request_id}")
def approve_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Child logs in -> Approves request -> Link is created.
    """
    if current_user.role != "child":
        raise HTTPException(status_code=403, detail="Only children can approve requests")

    # 1. Find Request
    req = db.query(models.ParentChildRequest).filter(models.ParentChildRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if req.child_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your request")

    # 2. Create the Official Link
    link = models.ParentChildLink(parent_id=req.parent_id, child_id=req.child_id)
    req.status = "approved"
    
    db.add(link)
    db.commit()
    return {"message": "Parent connected successfully!"}