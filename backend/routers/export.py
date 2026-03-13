from fastapi import APIRouter, Depends, HTTPException, Response, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload
from typing import Optional
from datetime import datetime
from io import BytesIO
import pandas as pd
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
)
from database import get_db
from auth import get_current_user, require_approver_or_admin
import models, schemas

router = APIRouter(prefix="/api/export", tags=["export"])


@router.get("/request/{request_id}/pdf")
def export_request_pdf(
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

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        rightMargin=2*cm, leftMargin=2*cm, topMargin=2*cm, bottomMargin=2*cm
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "Title", parent=styles["Heading1"],
        fontSize=18, textColor=colors.HexColor("#1e3a5f"),
        spaceAfter=6
    )
    subtitle_style = ParagraphStyle(
        "Subtitle", parent=styles["Normal"],
        fontSize=10, textColor=colors.HexColor("#6b7280"), spaceAfter=12
    )
    section_style = ParagraphStyle(
        "Section", parent=styles["Heading2"],
        fontSize=12, textColor=colors.HexColor("#1e3a5f"),
        spaceBefore=16, spaceAfter=6
    )
    body_style = styles["Normal"]

    elements = []

    # Header
    elements.append(Paragraph("NILA", title_style))
    elements.append(Paragraph("Workplace Access & Resource Request Management System", subtitle_style))
    elements.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#1e3a5f")))
    elements.append(Spacer(1, 12))

    elements.append(Paragraph("REQUEST SUMMARY", section_style))
    elements.append(Spacer(1, 6))

    def fmt_date(d):
        return d.strftime("%d %b %Y, %H:%M") if d else "—"

    status_colors = {
        "Submitted": "#3b82f6", "Under Review": "#f59e0b",
        "Approved": "#10b981", "Rejected": "#ef4444",
        "Fulfilled": "#8b5cf6", "Closed": "#6b7280",
    }
    priority_colors = {"Low": "#10b981", "Medium": "#f59e0b", "High": "#ef4444"}

    summary_data = [
        ["Request ID", req.request_number, "Status", req.status.value],
        ["Request Type", req.request_type.name, "Priority", req.priority.value],
        ["Requester", req.requester.name, "Approver", req.approver.name if req.approver else "—"],
        ["Created Date", fmt_date(req.created_date), "Requested Date", fmt_date(req.requested_date)],
        ["Target Resolution", fmt_date(req.target_resolution_date), "Approved Date", fmt_date(req.approved_date)],
        ["Fulfilled Date", fmt_date(req.fulfilled_date), "Closed Date", fmt_date(req.closed_date)],
    ]

    table = Table(summary_data, colWidths=[4*cm, 6*cm, 4*cm, 6*cm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
        ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#f1f5f9")),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("PADDING", (0, 0), (-1, -1), 6),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    elements.append(table)

    # Description
    elements.append(Paragraph("Description", section_style))
    elements.append(Paragraph(f"<b>Short Description:</b> {req.short_description}", body_style))
    elements.append(Spacer(1, 6))
    elements.append(Paragraph("<b>Justification:</b>", body_style))
    elements.append(Paragraph(req.justification, body_style))

    # Comments
    if req.comments:
        elements.append(Paragraph("Activity History", section_style))
        for c in req.comments:
            c_data = [
                [
                    Paragraph(f"<b>{c.author.name}</b>", body_style),
                    Paragraph(f"<i>{c.action_type.value.replace('_', ' ').title()}</i>", body_style),
                    Paragraph(fmt_date(c.timestamp), body_style),
                ],
                [Paragraph(c.content, body_style), "", ""],
            ]
            ct = Table(c_data, colWidths=[6*cm, 5*cm, 9*cm])
            ct.setStyle(TableStyle([
                ("SPAN", (0, 1), (-1, 1)),
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f1f5f9")),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]))
            elements.append(ct)
            elements.append(Spacer(1, 4))

    # Footer
    elements.append(Spacer(1, 20))
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cbd5e1")))
    elements.append(Paragraph(
        f"Generated by Nila on {datetime.utcnow().strftime('%d %b %Y, %H:%M UTC')}",
        ParagraphStyle("Footer", parent=body_style, fontSize=8, textColor=colors.grey)
    ))

    doc.build(elements)
    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={req.request_number}.pdf"}
    )


@router.get("/register/csv")
def export_register_csv(
    request_type_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    from_date: Optional[datetime] = Query(None),
    to_date: Optional[datetime] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_approver_or_admin),
):
    rows = _query_register(db, current_user, request_type_id, status, priority, from_date, to_date)
    df = pd.DataFrame(rows)
    csv_buf = BytesIO()
    df.to_csv(csv_buf, index=False)
    csv_buf.seek(0)
    return StreamingResponse(
        csv_buf,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=nila_register.csv"}
    )


@router.get("/register/excel")
def export_register_excel(
    request_type_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    from_date: Optional[datetime] = Query(None),
    to_date: Optional[datetime] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_approver_or_admin),
):
    rows = _query_register(db, current_user, request_type_id, status, priority, from_date, to_date)
    df = pd.DataFrame(rows)
    excel_buf = BytesIO()
    with pd.ExcelWriter(excel_buf, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Requests")
    excel_buf.seek(0)
    return StreamingResponse(
        excel_buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=nila_register.xlsx"}
    )


def _query_register(db, current_user, request_type_id, status, priority, from_date, to_date):
    q = db.query(models.Request).options(
        joinedload(models.Request.request_type),
        joinedload(models.Request.requester),
        joinedload(models.Request.approver),
    )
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

    reqs = q.order_by(models.Request.created_date.desc()).all()
    return [
        {
            "Request ID": r.request_number,
            "Request Type": r.request_type.name,
            "Requester": r.requester.name,
            "Priority": r.priority.value,
            "Status": r.status.value,
            "Short Description": r.short_description,
            "Created Date": r.created_date.strftime("%Y-%m-%d"),
            "Target Resolution Date": r.target_resolution_date.strftime("%Y-%m-%d"),
            "Approved Date": r.approved_date.strftime("%Y-%m-%d") if r.approved_date else "",
            "Fulfilled Date": r.fulfilled_date.strftime("%Y-%m-%d") if r.fulfilled_date else "",
            "Closed Date": r.closed_date.strftime("%Y-%m-%d") if r.closed_date else "",
            "Approver": r.approver.name if r.approver else "",
        }
        for r in reqs
    ]
