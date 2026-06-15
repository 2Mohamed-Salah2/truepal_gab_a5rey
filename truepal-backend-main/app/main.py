import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles  # <-- مكتبة الملفات الثابتة

# تحميل متغيرات البيئة
try:
    from dotenv import load_dotenv
    load_dotenv()
except Exception:
    pass

# استيراد ملفات المشروع
from .database import engine
from .models import models
from .routers import auth, relationships, chat, analytics, planning, stories, rewards, traits

# محاولة استيراد المجدول (عشان لو الملف مش موجود ميعملش كراش)
try:
    from .scheduler import start_scheduler, stop_scheduler
except ImportError:
    start_scheduler = None
    stop_scheduler = None

# --- LIFESPAN (بداية ونهاية التشغيل) ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. إنشاء جداول الداتا بيز لو مش موجودة
    models.Base.metadata.create_all(bind=engine)
    
    # 2. إنشاء فولدر الصوت (تم التعديل ليطابق المسار اللي عندك في الصورة)
    # هيعمل فولدر اسمه audio جوه app/static لو مش موجود
    os.makedirs("app/static/audio", exist_ok=True)

    # 3. تشغيل المجدول (لو موجود)
    if start_scheduler:
        await start_scheduler()
    
    yield  # التطبيق شغال هنا
    
    # 4. إيقاف المجدول عند الغلق
    if stop_scheduler:
        await stop_scheduler()

# --- تعريف التطبيق ---
app = FastAPI(title="TruePal API", lifespan=lifespan)

# --- إعدادات CORS (عشان الفرونت يكلم الباك) ---
# Allowed origins are read from the ALLOWED_ORIGINS env var (comma-separated).
# Using explicit origins is required when allow_credentials=True (wildcard is invalid/insecure).
_default_origins = "http://localhost:8000,http://localhost:19006,exp://127.0.0.1:19000"
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", _default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- أهم خطوة: فتح فولدر الـ Static ---
# التعديل: خليناه "app/static" عشان يشاور على الفولدر اللي ظهر في الصورة عندك
# كده أي رابط يبدأ بـ /static هيروح يقرأ من فولدر app/static
app.mount("/static", StaticFiles(directory="app/static"), name="static")

# --- تسجيل الروترات (Routers) ---
app.include_router(auth.router)
app.include_router(relationships.router)
app.include_router(chat.router)
app.include_router(analytics.router)
app.include_router(traits.router)
app.include_router(planning.router)
app.include_router(stories.router)
app.include_router(rewards.router)

# --- الصفحة الرئيسية ---
@app.get("/")
def root():
    return {
        "message": "TruePal System Online",
        "docs": "/docs",
        "static_files": "Serving from app/static"
    }