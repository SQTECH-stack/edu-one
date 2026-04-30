import os
import uuid
from fastapi import APIRouter, Depends, UploadFile, File as FastAPIFile, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_current_active_user
from app.config import settings

router = APIRouter(prefix="/files", tags=["文件"])

@router.post("/upload")
def upload_file(
    course_id: str,
    file: UploadFile = FastAPIFile(...),
    title: str = "",
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role('admin', 'teacher'))
):
    ext = os.path.splitext(file.filename or '')[1]
    filename = f"{uuid.uuid4().hex}{ext}"
    course_dir = os.path.join(settings.UPLOAD_DIR, "courses", course_id)
    os.makedirs(course_dir, exist_ok=True)
    filepath = os.path.join(course_dir, filename)
    with open(filepath, "wb") as f:
        f.write(file.file.read())
    resource = models.CourseResource(
        course_id=course_id,
        title=title or (file.filename or "未命名"),
        file_path=f"/uploads/courses/{course_id}/{filename}",
        file_type=file.content_type or "application/octet-stream"
    )
    db.add(resource)
    db.commit()
    db.refresh(resource)
    return resource

@router.get("/download/{resource_id}")
def download_file(resource_id: str, db: Session = Depends(get_db)):
    res = db.query(models.CourseResource).filter(models.CourseResource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="资源不存在")
    filepath = os.path.join(os.getcwd(), res.file_path.lstrip('/'))
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="文件不存在")
    return FileResponse(filepath, filename=res.title)
