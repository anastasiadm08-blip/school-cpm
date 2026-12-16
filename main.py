import os
import re
import hmac
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional, List

import httpx
import jwt
from fastapi import FastAPI, Depends, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field
from sqlalchemy import (
    create_engine,
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    Text,
    ForeignKey,
)
from sqlalchemy.orm import declarative_base, sessionmaker, Session, relationship

# =====================================================================
# 1. КОНФИГУРАЦИЯ И БАЗА ДАННЫХ (SQLite локально / PostgreSQL в облаке)
# =====================================================================
DEFAULT_DB_URL = "sqlite:////data/crm.db" if os.path.isdir("/data") else "sqlite:///./crm.db"
RAW_DB_URL = os.getenv("DATABASE_URL", DEFAULT_DB_URL).strip()
if RAW_DB_URL.startswith("postgres://"):
    DATABASE_URL = RAW_DB_URL.replace("postgres://", "postgresql://", 1)
else:
    DATABASE_URL = RAW_DB_URL

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine_kwargs = {"connect_args": connect_args}
if not DATABASE_URL.startswith("sqlite"):
    engine_kwargs["pool_pre_ping"] = True

engine = create_engine(DATABASE_URL, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

JWT_SECRET = os.getenv("JWT_SECRET", "change-me-in-timeweb-env-secret-key-2026")
JWT_ALG = "HS256"
ADMIN_LOGIN = os.getenv("ADMIN_LOGIN", "admin").strip()
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123").strip()
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
ADMIN_TELEGRAM_CHAT_ID = os.getenv("ADMIN_TELEGRAM_CHAT_ID", "").strip()
TG_SEND_CONTACTS = os.getenv("TG_SEND_CONTACTS", "false").lower() in ("1", "true", "yes")
CRM_PUBLIC_URL = os.getenv("CRM_PUBLIC_URL", "").strip()


def now_utc_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


# =====================================================================
# 2. МОДЕЛИ БАЗЫ ДАННЫХ
# =====================================================================
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, index=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    full_name = Column(String(128), nullable=False)
    role = Column(String(20), default="teacher", nullable=False)  # admin | teacher
    rate_per_lesson = Column(Integer, default=1000, nullable=False)
    telegram_chat_id = Column(String(64), default="", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=now_utc_naive)


class Lead(Base):
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, index=True)
    brand = Column(String(64), default="School")
    parent_name = Column(String(128), nullable=False)
    contact = Column(String(128), nullable=False)
    child_name = Column(String(128), default="")
    child_age = Column(String(32), default="")
    direction = Column(String(256), default="")
    preferred_channel = Column(String(64), default="Telegram")
    selected_plan = Column(String(256), default="")
    status = Column(String(32), default="new", index=True)
    # new | trial_scheduled | trial_done | paid | rejected
    teacher_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    trial_datetime = Column(String(64), default="")
    meet_link = Column(String(512), default="")
    diagnostic_notes = Column(Text, default="")
    admin_notes = Column(Text, default="")
    created_at = Column(DateTime, default=now_utc_naive)

    teacher = relationship("User", foreign_keys=[teacher_id])


class StudyGroup(Base):
    __tablename__ = "study_groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(160), nullable=False)
    track = Column(String(128), default="Python База")
    format_type = Column(String(32), default="group")  # group | hybrid | individual
    schedule_text = Column(String(160), default="")
    meet_link = Column(String(512), default="")
    teacher_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=now_utc_naive)

    teacher = relationship("User", foreign_keys=[teacher_id])
    students = relationship("Student", back_populates="group")


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    child_name = Column(String(128), nullable=False)
    child_age = Column(String(32), default="")
    parent_name = Column(String(128), default="")
    contact = Column(String(128), default="")
    preferred_channel = Column(String(64), default="Telegram")
    group_id = Column(Integer, ForeignKey("study_groups.id"), nullable=True)
    lessons_balance = Column(Integer, default=0, nullable=False)
    notes = Column(Text, default="")
    lead_id = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=now_utc_naive)

    group = relationship("StudyGroup", back_populates="students")


class LessonLog(Base):
    __tablename__ = "lesson_logs"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("study_groups.id"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    conducted_at = Column(DateTime, default=now_utc_naive)
    topic = Column(String(256), nullable=False)
    homework = Column(Text, default="")
    recording_link = Column(String(512), default="")
    teacher_rate_snapshot = Column(Integer, default=0, nullable=False)

    group = relationship("StudyGroup")
    teacher = relationship("User")
    attendances = relationship("Attendance", back_populates="lesson", cascade="all, delete-orphan")


class Attendance(Base):
    __tablename__ = "attendances"

    id = Column(Integer, primary_key=True, index=True)
    lesson_id = Column(Integer, ForeignKey("lesson_logs.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    present = Column(Boolean, default=True, nullable=False)
    deducted = Column(Boolean, default=True, nullable=False)
    comment = Column(String(512), default="")

    lesson = relationship("LessonLog", back_populates="attendances")
    student = relationship("Student")


# =====================================================================
# 3. БЕЗОПАСНОСТЬ И СЕССИИ (СОВМЕСТИМО С PYTHON 3.12+)
# =====================================================================
def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, hex_hash = stored.split("$", 1)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
        return hmac.compare_digest(dk.hex(), hex_hash)
    except Exception:
        return False


def create_token(user: User) -> str:
    payload = {
        "sub": str(user.id),
        "role": user.role,
        "exp": datetime.now(timezone.utc) + timedelta(days=14),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Требуется вход в систему")
    token = authorization.split(" ", 1)[1].strip()
    try:
        data = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
        user_id = int(data["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="Сессия истекла, войдите заново")

    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(status_code=401, detail="Пользователь не найден или отключен")
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Доступно только администратору")
    return user


# =====================================================================
# 4. ОТПРАВКА УВЕДОМЛЕНИЙ В TELEGRAM
# =====================================================================
async def send_tg_message(chat_id: str, text: str) -> bool:
    if not TELEGRAM_BOT_TOKEN or not chat_id:
        return False
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(url, json={"chat_id": chat_id.strip(), "text": text})
            return resp.status_code == 200
    except Exception as exc:
        print(f"[Telegram] Ошибка отправки: {exc}")
        return False


async def notify_admins(db: Session, text: str) -> None:
    targets = set()
    if ADMIN_TELEGRAM_CHAT_ID:
        targets.add(ADMIN_TELEGRAM_CHAT_ID.strip())
    admins = db.query(User).filter(User.role == "admin", User.is_active == True).all()
    for adm in admins:
        if adm.telegram_chat_id and adm.telegram_chat_id.strip():
            targets.add(adm.telegram_chat_id.strip())
    for cid in targets:
        await send_tg_message(cid, text)


# =====================================================================
# 5. ИНИЦИАЛИЗАЦИЯ FASTAPI И CORS
# =====================================================================
app = FastAPI(title="EdTech School Mini-CRM", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def normalize_double_slashes(request, call_next):
    path = request.scope.get("path", "")
    if "//" in path:
        request.scope["path"] = re.sub(r"/+", "/", path)
    return await call_next(request)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = db.query(User).count()
        if existing == 0:
            admin = User(
                username=ADMIN_LOGIN,
                password_hash=hash_password(ADMIN_PASSWORD),
                full_name="Основатель школы",
                role="admin",
                rate_per_lesson=1200,
                telegram_chat_id=ADMIN_TELEGRAM_CHAT_ID,
                is_active=True,
            )
            db.add(admin)
            db.commit()
            print(f"[Startup] Создан администратор: логин='{ADMIN_LOGIN}'")
    finally:
        db.close()


# =====================================================================
# 6. PYDANTIC-СХЕМЫ ЗАПРОСОВ
# =====================================================================
class WebsiteLeadIn(BaseModel):
    brand: str = "School"
    parentName: str = Field(..., min_length=1)
    contact: str = Field(..., min_length=2)
    childName: str = ""
    childAge: str = ""
    direction: str = "Подобрать на диагностике"
    preferredChannel: str = "Telegram"
    selectedPlan: str = ""
    consent152FZ: bool = True
    timestamp: Optional[str] = None


class LoginIn(BaseModel):
    username: str
    password: str


class UserCreateIn(BaseModel):
    username: str
    password: str
    full_name: str
    role: str = "teacher"
    rate_per_lesson: int = 1000
    telegram_chat_id: str = ""


class UserUpdateIn(BaseModel):
    full_name: Optional[str] = None
    password: Optional[str] = None
    role: Optional[str] = None
    rate_per_lesson: Optional[int] = None
    telegram_chat_id: Optional[str] = None
    is_active: Optional[bool] = None


class LeadUpdateIn(BaseModel):
    parent_name: Optional[str] = None
    contact: Optional[str] = None
    child_name: Optional[str] = None
    child_age: Optional[str] = None
    direction: Optional[str] = None
    preferred_channel: Optional[str] = None
    selected_plan: Optional[str] = None
    status: Optional[str] = None
    teacher_id: Optional[int] = None
    trial_datetime: Optional[str] = None
    meet_link: Optional[str] = None
    diagnostic_notes: Optional[str] = None
    admin_notes: Optional[str] = None
    notify_teacher: bool = False


class TrialFeedbackIn(BaseModel):
    child_name: Optional[str] = None
    diagnostic_notes: str
    mark_completed: bool = True


class ConvertLeadIn(BaseModel):
    child_name: str
    group_id: Optional[int] = None
    initial_lessons: int = 4
    notes: str = ""


class GroupIn(BaseModel):
    name: str
    track: str = "Python База"
    format_type: str = "group"
    schedule_text: str = ""
    meet_link: str = ""
    teacher_id: Optional[int] = None


class StudentIn(BaseModel):
    child_name: str
    child_age: str = ""
    parent_name: str = ""
    contact: str = ""
    preferred_channel: str = "Telegram"
    group_id: Optional[int] = None
    lessons_balance: int = 4
    notes: str = ""


class BalanceAdjustIn(BaseModel):
    delta: int


class AttendanceItemIn(BaseModel):
    student_id: int
    present: bool = True
    deduct: bool = True
    comment: str = ""


class ConductLessonIn(BaseModel):
    group_id: int
    topic: str
    homework: str = ""
    recording_link: str = ""
    attendances: List[AttendanceItemIn]


# =====================================================================
# 7. ВСПОМОГАТЕЛЬНАЯ СЕРИАЛИЗАЦИЯ С УЧЕТОМ РОЛЕЙ
# =====================================================================
def serialize_lead(lead: Lead, is_admin: bool) -> dict:
    return {
        "id": lead.id,
        "brand": lead.brand,
        "parent_name": lead.parent_name,
        "contact": lead.contact if is_admin else "Скрыто (у администратора)",
        "child_name": lead.child_name or "",
        "child_age": lead.child_age or "",
        "direction": lead.direction or "",
        "preferred_channel": lead.preferred_channel or "",
        "selected_plan": lead.selected_plan or "",
        "status": lead.status,
        "teacher_id": lead.teacher_id,
        "teacher_name": lead.teacher.full_name if lead.teacher else "",
        "trial_datetime": lead.trial_datetime or "",
        "meet_link": lead.meet_link or "",
        "diagnostic_notes": lead.diagnostic_notes or "",
        "admin_notes": lead.admin_notes if is_admin else "",
        "created_at": lead.created_at.isoformat() if lead.created_at else "",
    }


def serialize_student(st: Student, is_admin: bool) -> dict:
    return {
        "id": st.id,
        "child_name": st.child_name,
        "child_age": st.child_age,
        "parent_name": st.parent_name,
        "contact": st.contact if is_admin else "",
        "preferred_channel": st.preferred_channel if is_admin else "",
        "group_id": st.group_id,
        "group_name": st.group.name if st.group else "Без группы",
        "lessons_balance": st.lessons_balance,
        "notes": st.notes or "",
        "lead_id": st.lead_id,
    }


# =====================================================================
# 8. МАРШРУТЫ: ИНТЕРФЕЙС CRM, ВХОД И ПРИЕМ ЗАЯВОК С САЙТА
# =====================================================================
@app.get("/", response_class=HTMLResponse)
def serve_crm_ui():
    html_path = Path(__file__).parent / "crm.html"
    if not html_path.exists():
        return HTMLResponse("<h1>Файл crm.html не найден рядом с main.py</h1>", status_code=500)
    return HTMLResponse(html_path.read_text(encoding="utf-8"))


@app.get("/api/health")
def health_check():
    return {
        "ok": True,
        "telegram_configured": bool(TELEGRAM_BOT_TOKEN),
        "database_type": "sqlite" if DATABASE_URL.startswith("sqlite") else "postgresql",
        "persistent_data_dir": os.path.isdir("/data"),
    }


@app.post("/api/lead")
async def receive_website_lead(payload: WebsiteLeadIn, db: Session = Depends(get_db)):
    lead = Lead(
        brand=payload.brand.strip() or "School",
        parent_name=payload.parentName.strip(),
        contact=payload.contact.strip(),
        child_name=payload.childName.strip(),
        child_age=payload.childAge.strip(),
        direction=payload.direction.strip(),
        preferred_channel=payload.preferredChannel.strip(),
        selected_plan=payload.selectedPlan.strip(),
        status="new",
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)

    lines = [
        f"🔔 Новая заявка #{lead.id} ({lead.brand})",
        f"Возраст ученика: {lead.child_age or 'не указан'}",
        f"Направление: {lead.direction or 'не указано'}",
        f"Тариф: {lead.selected_plan or 'определим на диагностике'}",
        f"Способ связи: {lead.preferred_channel}",
    ]
    if TG_SEND_CONTACTS:
        lines.append(f"Родитель: {lead.parent_name} ({lead.contact})")
    else:
        lines.append("Контакт сохранен в базе CRM (152-ФЗ).")
    if CRM_PUBLIC_URL:
        lines.append(f"Открыть CRM: {CRM_PUBLIC_URL}")

    await notify_admins(db, "\n".join(lines))
    return {"ok": True, "lead_id": lead.id}


@app.post("/api/auth/login")
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username.strip()).first()
    if not user or not user.is_active or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")
    return {
        "token": create_token(user),
        "user": {
            "id": user.id,
            "username": user.username,
            "full_name": user.full_name,
            "role": user.role,
            "rate_per_lesson": user.rate_per_lesson,
            "telegram_chat_id": user.telegram_chat_id,
            "telegram_bot_configured": bool(TELEGRAM_BOT_TOKEN),
        },
    }


@app.get("/api/auth/me")
def get_me(user: User = Depends(get_current_user)):
    return {
        "id": user.id,
        "username": user.username,
        "full_name": user.full_name,
        "role": user.role,
        "rate_per_lesson": user.rate_per_lesson,
        "telegram_chat_id": user.telegram_chat_id,
        "telegram_bot_configured": bool(TELEGRAM_BOT_TOKEN),
    }


# =====================================================================
# 9. ДАШБОРД И АНАЛИТИКА
# =====================================================================
@app.get("/api/dashboard")
def get_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    now = now_utc_naive()
    month_start = datetime(now.year, now.month, 1)

    if user.role == "admin":
        total_leads = db.query(Lead).count()
        new_leads = db.query(Lead).filter(Lead.status == "new").count()
        scheduled_trials = db.query(Lead).filter(Lead.status == "trial_scheduled").count()
        paid_leads = db.query(Lead).filter(Lead.status == "paid").count()
        done_or_paid = db.query(Lead).filter(Lead.status.in_(["trial_done", "paid"])).count()
        conversion = round((paid_leads / done_or_paid) * 100) if done_or_paid > 0 else 0

        total_students = db.query(Student).count()
        low_balance_students = db.query(Student).filter(Student.lessons_balance <= 1).count()

        month_lessons = db.query(LessonLog).filter(LessonLog.conducted_at >= month_start).all()
        teacher_payout = sum(l.teacher_rate_snapshot for l in month_lessons)
        return {
            "role": "admin",
            "new_leads": new_leads,
            "total_leads": total_leads,
            "scheduled_trials": scheduled_trials,
            "conversion_percent": conversion,
            "total_students": total_students,
            "low_balance_students": low_balance_students,
            "month_lessons_count": len(month_lessons),
            "teacher_payout_month": teacher_payout,
        }
    else:
        my_trials = (
            db.query(Lead)
            .filter(Lead.teacher_id == user.id, Lead.status.in_(["trial_scheduled", "trial_done"]))
            .count()
        )
        my_groups = db.query(StudyGroup).filter(StudyGroup.teacher_id == user.id).count()
        my_month_lessons = (
            db.query(LessonLog)
            .filter(LessonLog.teacher_id == user.id, LessonLog.conducted_at >= month_start)
            .all()
        )
        earned = sum(l.teacher_rate_snapshot for l in my_month_lessons)
        return {
            "role": "teacher",
            "my_trials": my_trials,
            "my_groups": my_groups,
            "month_lessons_count": len(my_month_lessons),
            "earned_month": earned,
            "rate_per_lesson": user.rate_per_lesson,
        }


# =====================================================================
# 10. ВОРОНКА ЗАЯВОК И ПРОБНЫЕ УРОКИ
# =====================================================================
@app.get("/api/leads")
def list_leads(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(Lead)
    if user.role != "admin":
        q = q.filter(Lead.teacher_id == user.id)
    leads = q.order_by(Lead.id.desc()).all()
    return [serialize_lead(l, user.role == "admin") for l in leads]


@app.put("/api/leads/{lead_id}")
async def update_lead(
    lead_id: int,
    payload: LeadUpdateIn,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Заявка не найдена")

    for field in [
        "parent_name",
        "contact",
        "child_name",
        "child_age",
        "direction",
        "preferred_channel",
        "selected_plan",
        "status",
        "teacher_id",
        "trial_datetime",
        "meet_link",
        "diagnostic_notes",
        "admin_notes",
    ]:
        val = getattr(payload, field)
        if val is not None:
            setattr(lead, field, val)

    db.commit()
    db.refresh(lead)

    if payload.notify_teacher and lead.teacher and lead.teacher.telegram_chat_id:
        msg = (
            f"📅 Вам назначен пробный урок (заявка #{lead.id})\n"
            f"Ученик: {lead.child_name or 'Имя уточняется'} ({lead.child_age})\n"
            f"Направление: {lead.direction}\n"
            f"Время: {lead.trial_datetime or 'уточняется'}\n"
            f"Созвон: {lead.meet_link or 'ссылка в CRM'}"
        )
        await send_tg_message(lead.teacher.telegram_chat_id, msg)

    return serialize_lead(lead, True)


@app.post("/api/leads/{lead_id}/trial-feedback")
async def save_trial_feedback(
    lead_id: int,
    payload: TrialFeedbackIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    if user.role != "admin" and lead.teacher_id != user.id:
        raise HTTPException(status_code=403, detail="Нет доступа к этой диагностике")

    if payload.child_name is not None and payload.child_name.strip():
        lead.child_name = payload.child_name.strip()
    lead.diagnostic_notes = payload.diagnostic_notes.strip()
    if payload.mark_completed and lead.status in ("new", "trial_scheduled"):
        lead.status = "trial_done"

    db.commit()
    db.refresh(lead)

    await notify_admins(
        db,
        f"✅ Итоги пробного урока #{lead.id}\n"
        f"Преподаватель: {user.full_name}\n"
        f"Ученик: {lead.child_name or lead.parent_name} ({lead.child_age})\n"
        f"Вердикт: {lead.diagnostic_notes}",
    )
    return serialize_lead(lead, user.role == "admin")


@app.post("/api/leads/{lead_id}/convert")
def convert_lead_to_student(
    lead_id: int,
    payload: ConvertLeadIn,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Заявка не найдена")

    student = Student(
        child_name=payload.child_name.strip() or lead.child_name or f"Ученик ({lead.parent_name})",
        child_age=lead.child_age,
        parent_name=lead.parent_name,
        contact=lead.contact,
        preferred_channel=lead.preferred_channel,
        group_id=payload.group_id,
        lessons_balance=payload.initial_lessons,
        notes=payload.notes.strip() or lead.diagnostic_notes or "",
        lead_id=lead.id,
    )
    lead.status = "paid"
    lead.child_name = student.child_name
    db.add(student)
    db.commit()
    db.refresh(student)
    return serialize_student(student, True)


# =====================================================================
# 11. ГРУППЫ, УЧЕНИКИ И ПРОВЕДЕНИЕ ЗАНЯТИЙ
# =====================================================================
@app.get("/api/groups")
def list_groups(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(StudyGroup)
    if user.role != "admin":
        q = q.filter(StudyGroup.teacher_id == user.id)
    groups = q.order_by(StudyGroup.id.desc()).all()
    result = []
    for g in groups:
        result.append(
            {
                "id": g.id,
                "name": g.name,
                "track": g.track,
                "format_type": g.format_type,
                "schedule_text": g.schedule_text,
                "meet_link": g.meet_link,
                "teacher_id": g.teacher_id,
                "teacher_name": g.teacher.full_name if g.teacher else "Не назначен",
                "students": [serialize_student(s, user.role == "admin") for s in g.students],
            }
        )
    return result


@app.post("/api/groups")
def create_group(payload: GroupIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    g = StudyGroup(
        name=payload.name.strip(),
        track=payload.track.strip(),
        format_type=payload.format_type,
        schedule_text=payload.schedule_text.strip(),
        meet_link=payload.meet_link.strip(),
        teacher_id=payload.teacher_id,
    )
    db.add(g)
    db.commit()
    db.refresh(g)
    return {"ok": True, "id": g.id}


@app.put("/api/groups/{group_id}")
def update_group(
    group_id: int,
    payload: GroupIn,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    g = db.query(StudyGroup).filter(StudyGroup.id == group_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Группа не найдена")
    g.name = payload.name.strip()
    g.track = payload.track.strip()
    g.format_type = payload.format_type
    g.schedule_text = payload.schedule_text.strip()
    g.meet_link = payload.meet_link.strip()
    g.teacher_id = payload.teacher_id
    db.commit()
    return {"ok": True}


@app.get("/api/students")
def list_students(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(Student)
    if user.role != "admin":
        my_group_ids = [
            g.id for g in db.query(StudyGroup).filter(StudyGroup.teacher_id == user.id).all()
        ]
        if not my_group_ids:
            return []
        q = q.filter(Student.group_id.in_(my_group_ids))
    students = q.order_by(Student.id.desc()).all()
    return [serialize_student(s, user.role == "admin") for s in students]


@app.post("/api/students")
def create_student(payload: StudentIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    st = Student(
        child_name=payload.child_name.strip(),
        child_age=payload.child_age.strip(),
        parent_name=payload.parent_name.strip(),
        contact=payload.contact.strip(),
        preferred_channel=payload.preferred_channel.strip(),
        group_id=payload.group_id,
        lessons_balance=payload.lessons_balance,
        notes=payload.notes.strip(),
    )
    db.add(st)
    db.commit()
    db.refresh(st)
    return serialize_student(st, True)


@app.put("/api/students/{student_id}")
def update_student(
    student_id: int,
    payload: StudentIn,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    st = db.query(Student).filter(Student.id == student_id).first()
    if not st:
        raise HTTPException(status_code=404, detail="Ученик не найден")
    st.child_name = payload.child_name.strip()
    st.child_age = payload.child_age.strip()
    st.parent_name = payload.parent_name.strip()
    st.contact = payload.contact.strip()
    st.preferred_channel = payload.preferred_channel.strip()
    st.group_id = payload.group_id
    st.lessons_balance = payload.lessons_balance
    st.notes = payload.notes.strip()
    db.commit()
    return serialize_student(st, True)


@app.post("/api/students/{student_id}/balance")
def adjust_balance(
    student_id: int,
    payload: BalanceAdjustIn,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    st = db.query(Student).filter(Student.id == student_id).first()
    if not st:
        raise HTTPException(status_code=404, detail="Ученик не найден")
    st.lessons_balance += payload.delta
    db.commit()
    return {"ok": True, "lessons_balance": st.lessons_balance}


@app.post("/api/lessons")
async def conduct_lesson(
    payload: ConductLessonIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    group = db.query(StudyGroup).filter(StudyGroup.id == payload.group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Группа не найдена")
    if user.role != "admin" and group.teacher_id != user.id:
        raise HTTPException(status_code=403, detail="Вы не ведете эту группу")

    teacher_for_rate = group.teacher if (user.role == "admin" and group.teacher) else user
    lesson = LessonLog(
        group_id=group.id,
        teacher_id=teacher_for_rate.id,
        topic=payload.topic.strip(),
        homework=payload.homework.strip(),
        recording_link=payload.recording_link.strip(),
        teacher_rate_snapshot=teacher_for_rate.rate_per_lesson,
    )
    db.add(lesson)
    db.flush()

    low_balance_alerts = []
    for item in payload.attendances:
        st = db.query(Student).filter(Student.id == item.student_id).first()
        if not st:
            continue
        if item.deduct:
            st.lessons_balance -= 1
            if st.lessons_balance <= 1:
                low_balance_alerts.append(f"{st.child_name} (осталось: {st.lessons_balance})")
        att = Attendance(
            lesson_id=lesson.id,
            student_id=st.id,
            present=item.present,
            deducted=item.deduct,
            comment=item.comment.strip(),
        )
        db.add(att)

    db.commit()

    if low_balance_alerts:
        await notify_admins(
            db,
            "⚠️ Пора продлевать абонемент после урока «"
            + group.name
            + "»:\n• "
            + "\n• ".join(low_balance_alerts),
        )
    return {"ok": True, "lesson_id": lesson.id}


@app.get("/api/lessons")
def list_lessons(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(LessonLog)
    if user.role != "admin":
        q = q.filter(LessonLog.teacher_id == user.id)
    logs = q.order_by(LessonLog.id.desc()).limit(50).all()
    out = []
    for l in logs:
        out.append(
            {
                "id": l.id,
                "group_name": l.group.name if l.group else "",
                "teacher_name": l.teacher.full_name if l.teacher else "Удаленный сотрудник",
                "conducted_at": l.conducted_at.isoformat() if l.conducted_at else "",
                "topic": l.topic,
                "homework": l.homework,
                "recording_link": l.recording_link,
                "rate": l.teacher_rate_snapshot,
                "attendances": [
                    {
                        "student_name": a.student.child_name if a.student else "",
                        "present": a.present,
                        "deducted": a.deducted,
                        "comment": a.comment,
                    }
                    for a in l.attendances
                ],
            }
        )
    return out


@app.get("/api/students/{student_id}/report")
def generate_monthly_report(
    student_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    st = db.query(Student).filter(Student.id == student_id).first()
    if not st:
        raise HTTPException(status_code=404, detail="Ученик не найден")
    if user.role != "admin":
        if not st.group or st.group.teacher_id != user.id:
            raise HTTPException(status_code=403, detail="Нет доступа к этому ученику")

    since = now_utc_naive() - timedelta(days=31)
    records = (
        db.query(Attendance)
        .join(LessonLog, Attendance.lesson_id == LessonLog.id)
        .filter(Attendance.student_id == st.id, LessonLog.conducted_at >= since)
        .order_by(LessonLog.conducted_at.asc())
        .all()
    )

    total_cnt = len(records)
    present_cnt = sum(1 for r in records if r.present)
    topics = [f"• {r.lesson.topic}" for r in records if r.lesson and r.lesson.topic]
    comments = [f"• {r.lesson.topic}: {r.comment}" for r in records if r.comment]

    greeting = f"Здравствуйте, {st.parent_name}!" if st.parent_name else "Здравствуйте!"
    lines = [
        greeting,
        f"Направляем ежемесячный отчет по обучению ({st.child_name}, курс «{st.group.track if st.group else 'Программирование'}»).",
        "",
        f"📊 Посещаемость за месяц: {present_cnt} из {total_cnt} занятий.",
    ]
    if topics:
        lines.append("\n💻 Пройденные темы и практика:")
        lines.extend(topics)
    if comments:
        lines.append("\n💬 Комментарии преподавателя:")
        lines.extend(comments)

    lines.append(f"\nОстаток занятий на абонементе: {st.lessons_balance}.")
    lines.append("Если есть вопросы по прогрессу или домашним заданиям — с радостью ответим!")

    return {"report_text": "\n".join(lines)}


# =====================================================================
# 12. УПРАВЛЕНИЕ КОМАНДОЙ И ПОМОЩНИК TELEGRAM-БОТА
# =====================================================================
@app.get("/api/users")
def list_users(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.id.asc()).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "full_name": u.full_name,
            "role": u.role,
            "rate_per_lesson": u.rate_per_lesson,
            "telegram_chat_id": u.telegram_chat_id,
            "is_active": u.is_active,
        }
        for u in users
    ]


@app.post("/api/users")
def create_user(payload: UserCreateIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    uname = payload.username.strip()
    if db.query(User).filter(User.username == uname).first():
        raise HTTPException(status_code=400, detail="Такой логин уже занят")
    u = User(
        username=uname,
        password_hash=hash_password(payload.password.strip()),
        full_name=payload.full_name.strip(),
        role=payload.role if payload.role in ("admin", "teacher") else "teacher",
        rate_per_lesson=payload.rate_per_lesson,
        telegram_chat_id=payload.telegram_chat_id.strip(),
        is_active=True,
    )
    db.add(u)
    db.commit()
    return {"ok": True, "id": u.id}


@app.put("/api/users/{user_id}")
def update_user(
    user_id: int,
    payload: UserUpdateIn,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    if payload.full_name is not None:
        u.full_name = payload.full_name.strip()
    if payload.password:
        u.password_hash = hash_password(payload.password.strip())
    if payload.role in ("admin", "teacher"):
        u.role = payload.role
    if payload.rate_per_lesson is not None:
        u.rate_per_lesson = payload.rate_per_lesson
    if payload.telegram_chat_id is not None:
        u.telegram_chat_id = payload.telegram_chat_id.strip()
    if payload.is_active is not None:
        u.is_active = payload.is_active
    db.commit()
    return {"ok": True}


@app.delete("/api/users/{user_id}")
def delete_user(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")
    if u.id == admin.id:
        raise HTTPException(status_code=400, detail="Нельзя удалить свой собственный аккаунт")
    if u.role == "admin":
        other_admins = (
            db.query(User)
            .filter(User.role == "admin", User.is_active == True, User.id != u.id)
            .count()
        )
        if other_admins == 0:
            raise HTTPException(
                status_code=400,
                detail="Нельзя удалить единственного активного администратора",
            )

    db.query(Lead).filter(Lead.teacher_id == u.id).update(
        {Lead.teacher_id: None}, synchronize_session=False
    )
    db.query(StudyGroup).filter(StudyGroup.teacher_id == u.id).update(
        {StudyGroup.teacher_id: None}, synchronize_session=False
    )

    try:
        db.delete(u)
        db.commit()
    except Exception:
        db.rollback()
        db.query(Lead).filter(Lead.teacher_id == user_id).update(
            {Lead.teacher_id: None}, synchronize_session=False
        )
        db.query(StudyGroup).filter(StudyGroup.teacher_id == user_id).update(
            {StudyGroup.teacher_id: None}, synchronize_session=False
        )
        db.query(LessonLog).filter(LessonLog.teacher_id == user_id).update(
            {LessonLog.teacher_id: admin.id}, synchronize_session=False
        )
        u_retry = db.query(User).filter(User.id == user_id).first()
        if u_retry:
            db.delete(u_retry)
        db.commit()

    return {"ok": True}


@app.get("/api/telegram/updates")
async def check_telegram_updates(admin: User = Depends(require_admin)):
    if not TELEGRAM_BOT_TOKEN:
        return {
            "configured": False,
            "chats": [],
            "message": "Переменная TELEGRAM_BOT_TOKEN пока не задана в настройках сервера.",
        }
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/getUpdates"
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url)
            data = resp.json()
    except Exception as exc:
        return {"configured": True, "chats": [], "message": f"Ошибка связи с Telegram: {exc}"}

    seen = {}
    for item in data.get("result", []):
        msg = item.get("message") or item.get("my_chat_member") or {}
        chat = msg.get("chat") or {}
        cid = chat.get("id")
        if cid is not None:
            title = (
                chat.get("title")
                or " ".join(filter(None, [chat.get("first_name"), chat.get("last_name")])).strip()
                or chat.get("username")
                or "Чат"
            )
            seen[str(cid)] = {
                "chat_id": str(cid),
                "title": title,
                "username": chat.get("username") or "",
                "type": chat.get("type") or "private",
            }
    return {
        "configured": True,
        "chats": list(seen.values()),
        "message": "Напишите боту /start в Telegram и обновите список, если вашего чата еще нет.",
    }


@app.post("/api/telegram/test")
async def send_test_telegram(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    if not TELEGRAM_BOT_TOKEN:
        raise HTTPException(status_code=400, detail="TELEGRAM_BOT_TOKEN не задан в переменных окружения")
    await notify_admins(db, "✅ Тестовое уведомление из вашей CRM онлайн-школы работает!")
    return {"ok": True}


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
