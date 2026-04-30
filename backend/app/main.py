from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.database import engine, Base
from app.config import settings

from app.routers import (
    auth, users, categories, courses, teaching_plans,
    exams, vms, cluster, career_paths, progress,
    logs, schedules, qna, settings as settings_router,
    stats, files, notifications
)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="网络靶场教学平台 API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

app.include_router(auth.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(categories.router, prefix="/api")
app.include_router(courses.router, prefix="/api")
app.include_router(teaching_plans.router, prefix="/api")
app.include_router(exams.router, prefix="/api")
app.include_router(vms.router, prefix="/api")
app.include_router(cluster.router, prefix="/api")
app.include_router(career_paths.router, prefix="/api")
app.include_router(progress.router, prefix="/api")
app.include_router(logs.router, prefix="/api")
app.include_router(schedules.router, prefix="/api")
app.include_router(qna.router, prefix="/api")
app.include_router(settings_router.router, prefix="/api")
app.include_router(stats.router, prefix="/api")
app.include_router(files.router, prefix="/api")
app.include_router(notifications.router, prefix="/api")

@app.get("/api/health")
def health_check():
    return {"status": "ok"}
