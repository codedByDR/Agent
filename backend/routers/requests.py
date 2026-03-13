from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_
from datetime import datetime, timezone
from typing import Optional
from database import get_db
from auth import get_current_user, require_approver_or_admin
import models, schemas
from utils import calculate_target_date, generate_request_number

router = APIRouter(prefix="/api/requests", tags=["requests"])


def _serialize_request(req: models.Request) -> schemas.RequestOut:
    return schemas.RequestOut(
        id=req.id,
        request_number=req.request_number,
        request_type_id=req.request_type_id,
        request_type_name=req.request_type.name,
        requester_id=req.requester_id,
        requester_name=req.requester.name,
        approver_id=req.approver_id,
        approver_name=req.approver.name if req.approver else None,
        short_description=req.short_description,
        justification=req.justification,
        priority=req.priority,
        status=req.status,
        requested_date=req.requested_date,
        created_date=req.created_date,
        target_resolution_date=req.target_resolution_date,
        approved_date=req.approved_date,
        fulfilled_date=req.fulfilled_date,
        closed_date=req.closed_date,
        comments=[
            schemas.CommentOut(
                id=c.id,
                request_id=c.request_id,
                author_id=c.author_id,
                author_name=c.author.name,
                content=c.content,
                action_type=c.action_type,
                timestamp=c.timestamp,
            )
            for c in req.comments
        ],
    )


@router.post("", response_model=schemas.RequestOut, status_code=201)
def create_request(
    payload: schemas.RequestCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    rtype = db.query(models.RequestType).filter(
        models.RequestType.id == payload.request_type_id,
        models.RequestType.is_active == True
    ).first()
    if not rtype:
        raise HTTPException(status_code=404, detail="Request type not found")

    target_date = calculate_target_date(rtype.turnaround_days, payload.priority)
    request_number = generate_request_number(db)

    req = models.Request(
        request_number=request_number,
        request_type_id=payload.request_type_id,
        requester_id=current_user.id,
        short_description=payload.short_description,
        justification=payload.justification,
        priority=payload.priority,
        requested_date=payload.requested_date,
        status=models.RequestStatus.submitted,
        target_resolution_date=target_date,
        created_date=datetime.now(timezone.utc),
    )
    db.add(req)
    db.flush()

    comment = models.Comment(
        request_id=req.id,
        author_id=current_user.id,
        content=f"Request {request_number} created.",
        action_type=models.ActionType.creation,
    )
    db.add(comment)
    db.commit()
    db.refresh(req)

    req = db.query(models.Request).options(
        joinedload(models.Request.request_type),
        joinedload(models.Request.requester),
        joinedload(models.Request.approver),
        joinedload(models.Request.comments).joinedload(models.Comment.author),
    ).filter(models.Request.id == req.id).first()
    return _serialize_request(req)


@router.get("", response_model=list[schemas.RequestListItem])
def list_requests(
    request_type_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    from_date: Optional[datetime] = Query(None),
    to_date: Optional[datetime] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    q = db.query(models.Request).options(
        joinedload(models.Request.request_type),
        joinedload(models.Request.requester),
    )

    # Employees only see their own requests
    if current_user.role == models.UserRole.employee:
        q = q.filter(models.Request.requester_id == current_user.id)

    if request_type_id:
        q = q.filter(models.Request.request_type_id == request_type_id)
    if status:
        q = q.filter(models.Request.status == status)
    if priority:
        q = q.filter(models.Request.priority == priority)
    if from_date:
        q = q.filter(models.Request.created_date >= from_date)
    if to_date:
        q = q.filter(models.Request.created_date <= to_date)
    if search:
        q = q.filter(
            or_(
                models.Request.request_number.ilike(f"%{search}%"),
                models.Request.short_description.ilike(f"%{search}%"),
            )
        )

    requests = q.order_by(models.Request.created_date.desc()).all()
    return [
        schemas.RequestListItem(
            id=r.id,
            request_number=r.request_number,
            request_type_name=r.request_type.name,
            requester_name=r.requester.name,
            short_description=r.short_description,
            priority=r.priority,
            status=r.status,
            created_date=r.created_date,
            target_resolution_date=r.target_resolution_date,
        )
        for r in requests
    ]


@router.get("/types", response_model=list[schemas.RequestTypeOut])
def get_request_types(db: Session = Depends(get_db), _=Depends(get_current_user)):
    return db.query(models.RequestType).filter(models.RequestType.is_active == True).all()


@router.put("/types/{type_id}", response_model=schemas.RequestTypeOut)
def update_request_type(
    type_id: int,
    payload: schemas.RequestTypeUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_approver_or_admin),
):
    rtype = db.query(models.RequestType).filter(models.RequestType.id == type_id).first()
    if not rtype:
        raise HTTPException(status_code=404, detail="Request type not found")
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(rtype, field, value)
    db.commit()
    db.refresh(rtype)
    return rtype


@router.get("/{request_id}", response_model=schemas.RequestOut)
def get_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    req = db.query(models.Request).options(
        joinedload(models.Request.request_type),
        joinedload(models.Request.requester),
        joinedload(models.Request.approver),
        joinedload(models.Request.comments).joinedload(models.Comment.author),
    ).filter(models.Request.id == request_id).first()

    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if current_user.role == models.UserRole.employee and req.requester_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return _serialize_request(req)


@router.put("/{request_id}", response_model=schemas.RequestOut)
def update_request(
    request_id: int,
    payload: schemas.RequestUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    req = db.query(models.Request).filter(models.Request.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.requester_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    if req.status != models.RequestStatus.submitted:
        raise HTTPException(status_code=400, detail="Request can only be edited while in Submitted status")

    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(req, field, value)

    if payload.priority:
        rtype = db.query(models.RequestType).filter(models.RequestType.id == req.request_type_id).first()
        req.target_resolution_date = calculate_target_date(rtype.turnaround_days, payload.priority)

    comment = models.Comment(
        request_id=req.id,
        author_id=current_user.id,
        content="Request details updated.",
        action_type=models.ActionType.edit,
    )
    db.add(comment)
    db.commit()
    db.refresh(req)

    req = db.query(models.Request).options(
        joinedload(models.Request.request_type),
        joinedload(models.Request.requester),
        joinedload(models.Request.approver),
        joinedload(models.Request.comments).joinedload(models.Comment.author),
    ).filter(models.Request.id == req.id).first()
    return _serialize_request(req)


@router.post("/{request_id}/review", response_model=schemas.RequestOut)
def move_to_review(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_approver_or_admin),
):
    req = _get_req(request_id, db)
    if req.status != models.RequestStatus.submitted:
        raise HTTPException(status_code=400, detail="Request must be in Submitted status")
    req.status = models.RequestStatus.under_review
    db.add(models.Comment(
        request_id=req.id, author_id=current_user.id,
        content="Request moved to Under Review.",
        action_type=models.ActionType.status_change,
    ))
    db.commit()
    return _get_serialized(request_id, db)


@router.post("/{request_id}/approve", response_model=schemas.RequestOut)
def approve_request(
    request_id: int,
    payload: schemas.ActionRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_approver_or_admin),
):
    if not payload.comment.strip():
        raise HTTPException(status_code=400, detail="Approval comment is required")
    req = _get_req(request_id, db)
    if req.status != models.RequestStatus.under_review:
        raise HTTPException(status_code=400, detail="Request must be Under Review to approve")
    req.status = models.RequestStatus.approved
    req.approver_id = current_user.id
    req.approved_date = datetime.now(timezone.utc)
    db.add(models.Comment(
        request_id=req.id, author_id=current_user.id,
        content=payload.comment,
        action_type=models.ActionType.approval,
    ))
    db.commit()
    return _get_serialized(request_id, db)


@router.post("/{request_id}/reject", response_model=schemas.RequestOut)
def reject_request(
    request_id: int,
    payload: schemas.ActionRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_approver_or_admin),
):
    if not payload.comment.strip():
        raise HTTPException(status_code=400, detail="Rejection reason is required")
    req = _get_req(request_id, db)
    if req.status not in (models.RequestStatus.under_review, models.RequestStatus.submitted):
        raise HTTPException(status_code=400, detail="Request cannot be rejected at this stage")
    req.status = models.RequestStatus.rejected
    req.approver_id = current_user.id
    db.add(models.Comment(
        request_id=req.id, author_id=current_user.id,
        content=payload.comment,
        action_type=models.ActionType.rejection,
    ))
    db.commit()
    return _get_serialized(request_id, db)


@router.post("/{request_id}/fulfill", response_model=schemas.RequestOut)
def fulfill_request(
    request_id: int,
    payload: schemas.ActionRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_approver_or_admin),
):
    req = _get_req(request_id, db)
    rtype = db.query(models.RequestType).filter(models.RequestType.id == req.request_type_id).first()

    if rtype.requires_approval and req.status != models.RequestStatus.approved:
        raise HTTPException(status_code=400, detail="Request must be Approved before fulfillment")
    if not rtype.requires_approval and req.status != models.RequestStatus.under_review:
        raise HTTPException(status_code=400, detail="Request must be Under Review for fulfillment")

    req.status = models.RequestStatus.fulfilled
    req.fulfilled_date = datetime.now(timezone.utc)
    db.add(models.Comment(
        request_id=req.id, author_id=current_user.id,
        content=payload.comment or "Request fulfilled.",
        action_type=models.ActionType.fulfillment,
    ))
    db.commit()
    return _get_serialized(request_id, db)


@router.post("/{request_id}/close", response_model=schemas.RequestOut)
def close_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    req = _get_req(request_id, db)
    if req.status != models.RequestStatus.fulfilled:
        raise HTTPException(status_code=400, detail="Only fulfilled requests can be closed")
    if current_user.role == models.UserRole.employee and req.requester_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    req.status = models.RequestStatus.closed
    req.closed_date = datetime.now(timezone.utc)
    db.add(models.Comment(
        request_id=req.id, author_id=current_user.id,
        content="Request closed.",
        action_type=models.ActionType.closure,
    ))
    db.commit()
    return _get_serialized(request_id, db)


@router.post("/{request_id}/comment", response_model=schemas.CommentOut)
def add_comment(
    request_id: int,
    payload: schemas.ActionRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    req = _get_req(request_id, db)
    if req.status == models.RequestStatus.closed:
        raise HTTPException(status_code=400, detail="Cannot comment on a closed request")
    if not payload.comment.strip():
        raise HTTPException(status_code=400, detail="Comment cannot be empty")

    c = models.Comment(
        request_id=req.id,
        author_id=current_user.id,
        content=payload.comment,
        action_type=models.ActionType.comment,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return schemas.CommentOut(
        id=c.id,
        request_id=c.request_id,
        author_id=c.author_id,
        author_name=current_user.name,
        content=c.content,
        action_type=c.action_type,
        timestamp=c.timestamp,
    )


def _get_req(request_id: int, db: Session) -> models.Request:
    req = db.query(models.Request).filter(models.Request.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


def _get_serialized(request_id: int, db: Session) -> schemas.RequestOut:
    req = db.query(models.Request).options(
        joinedload(models.Request.request_type),
        joinedload(models.Request.requester),
        joinedload(models.Request.approver),
        joinedload(models.Request.comments).joinedload(models.Comment.author),
    ).filter(models.Request.id == request_id).first()
    return _serialize_request(req)
