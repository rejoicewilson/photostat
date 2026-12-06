import os
import re
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from uuid import UUID

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

load_dotenv()
app = FastAPI(title="e-Waves DigiCare", docs_url=None, redoc_url=None)
IST = timezone(timedelta(hours=5, minutes=30))


def admin_email():
    value = os.getenv('ADMIN_RECOVERY_EMAIL')
    if not value:
        raise HTTPException(503, 'Admin recovery email is not configured.')
    return value


def config():
    values = [os.getenv("SUPABASE_URL"),
              os.getenv("SUPABASE_PUBLISHABLE_KEY") or os.getenv("SUPABASE_ANON_KEY"),
              os.getenv("SUPABASE_SECRET_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY")]
    if not all(values):
        raise HTTPException(503, "Database setup is pending. Configure the server environment variables.")
    return values


def remote(path, method="GET", data=None, token=None, service=False, params=None):
    url, anon, secret = config()
    key = secret if service else anon
    headers = {"apikey": key, "Prefer": "return=representation"}
    # New API keys are not JWTs. Only user tokens or legacy JWT keys go here.
    if token:
        headers["Authorization"] = f"Bearer {token}"
    elif not key.startswith(("sb_publishable_", "sb_secret_")):
        headers["Authorization"] = f"Bearer {key}"
    try:
        response = httpx.request(method, url.rstrip("/") + path, headers=headers, json=data, params=params, timeout=25)
    except httpx.RequestError:
        raise HTTPException(503, "Cannot reach the database. Please retry.")
    if response.is_error:
        status = response.status_code
        if status == 429:
            raise HTTPException(429, "Too many requests. Please try again later.")
        raise HTTPException(400 if status < 500 else 503, "Request could not be completed. Check permissions and supplied details.")
    return response.json() if response.content else None


def identity(request):
    token = request.headers.get("authorization", "").removeprefix("Bearer ")
    if not token:
        raise HTTPException(401, "Please sign in.")
    try:
        user = remote("/auth/v1/user", token=token)
    except HTTPException:
        raise HTTPException(401, "Session expired. Please sign in again.")
    rows = remote("/rest/v1/profiles", token=token, params={"id": "eq." + user["id"], "select": "*"})
    if not rows or not rows[0]["active"]:
        raise HTTPException(403, "Account is inactive.")
    return token, rows[0]


def admin(request):
    token, profile = identity(request)
    if profile["role"] != "admin":
        raise HTTPException(403, "Admin access required.")
    return token, profile


class Login(BaseModel):
    username: str = Field(min_length=1, max_length=40, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=1, max_length=128)


class Entry(BaseModel):
    category_id: UUID
    description: str = Field(min_length=1, max_length=200)
    amount: Decimal = Field(gt=0, le=9999999, decimal_places=2)
    payment: str = Field(pattern="^(Cash|UPI)$")
    version: int | None = None


class Staff(BaseModel):
    username: str = Field(min_length=3, max_length=40, pattern=r"^[a-z0-9_.-]+$")
    name: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=10, max_length=128)


class StaffUpdate(BaseModel):
    active: bool | None = None
    password: str | None = Field(default=None, min_length=10, max_length=128)


class Category(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    name_ml: str = Field(min_length=1, max_length=100)
    active: bool = True


@app.get("/api/health")
def health():
    try:
        config()
        configured = True
    except HTTPException:
        configured = False
    return {"status": "ok", "configured": configured}


@app.post("/api/login")
def login(body: Login):
    # Username mapping is deterministic; no public profile lookup or public sign-up.
    username = body.username.lower()
    email = admin_email() if username == "admin" else username + "@staff.ewaves.invalid"
    try:
        result = remote("/auth/v1/token?grant_type=password", "POST", {"email": email, "password": body.password})
    except HTTPException as exc:
        if exc.status_code == 429:
            raise
        raise HTTPException(401, "Invalid username or password.")
    return {k: result[k] for k in ("access_token", "refresh_token")}


@app.post("/api/refresh")
def refresh(body: dict):
    result = remote("/auth/v1/token?grant_type=refresh_token", "POST", {"refresh_token": body.get("refresh_token", "")})
    return {k: result[k] for k in ("access_token", "refresh_token")}


@app.post("/api/logout")
def logout(request: Request):
    token, _ = identity(request)
    remote("/auth/v1/logout", "POST", token=token)
    return {"ok": True}


@app.post("/api/recover")
def recover():
    remote("/auth/v1/recover", "POST", {"email": admin_email()}, params={"redirect_to": os.getenv("APP_URL", "http://localhost:5173") + "/?recovery=1"})
    return {"ok": True}


@app.post("/api/password")
def password(request: Request, body: StaffUpdate):
    token, _ = admin(request)
    if not body.password:
        raise HTTPException(400, "Password required.")
    remote("/auth/v1/user", "PUT", {"password": body.password}, token=token)
    return {"ok": True}


@app.get("/api/me")
def me(request: Request):
    return identity(request)[1]


@app.get("/api/categories")
def categories(request: Request):
    token, _ = identity(request)
    return remote("/rest/v1/categories", token=token, params={"select": "*", "order": "created_at.asc"})


@app.post("/api/categories")
def create_category(request: Request, body: Category):
    token, _ = admin(request)
    return remote("/rest/v1/categories", "POST", body.model_dump(), token=token)


@app.patch("/api/categories/{category_id}")
def edit_category(category_id: UUID, request: Request, body: Category):
    token, _ = admin(request)
    return remote("/rest/v1/categories", "PATCH", body.model_dump(), token=token, params={"id": "eq." + str(category_id)})


@app.get("/api/staff")
def staff(request: Request):
    token, _ = admin(request)
    return remote("/rest/v1/profiles", token=token, params={"select": "*", "order": "name.asc"})


@app.post("/api/staff")
def create_staff(request: Request, body: Staff):
    token, _ = admin(request)
    if body.username == "admin":
        raise HTTPException(400, "Username is reserved.")
    user = remote("/auth/v1/admin/users", "POST", {"email": body.username + "@staff.ewaves.invalid", "password": body.password, "email_confirm": True}, service=True)
    try:
        return remote("/rest/v1/profiles", "POST", {"id": user["id"], "username": body.username, "name": body.name, "role": "staff"}, token=token)
    except HTTPException:
        remote("/auth/v1/admin/users/" + user["id"], "DELETE", service=True)
        raise


@app.patch("/api/staff/{staff_id}")
def update_staff(staff_id: UUID, request: Request, body: StaffUpdate):
    token, _ = admin(request)
    target = remote("/rest/v1/profiles", token=token, params={"id": "eq." + str(staff_id)})
    if not target or target[0]["role"] != "staff":
        raise HTTPException(400, "Select a staff account.")
    if body.active is not None:
        remote("/rest/v1/profiles", "PATCH", {"active": body.active}, token=token, params={"id": "eq." + str(staff_id)})
    if body.password:
        remote("/auth/v1/admin/users/" + str(staff_id), "PUT", {"password": body.password}, service=True)
    return {"ok": True}


def bounds(start: date, end: date):
    if end < start:
        raise HTTPException(400, "End date must follow start date.")
    return datetime.combine(start, time.min, IST).isoformat(), datetime.combine(end + timedelta(days=1), time.min, IST).isoformat()


@app.get("/api/entries")
def entries(request: Request, start: date, end: date, staff_id: UUID | None = None, category_id: UUID | None = None, payment: str | None = None):
    token, user = identity(request)
    low, high = bounds(start, end)
    params = {"select": "*", "and": f"(created_at.gte.{low},created_at.lt.{high})", "deleted_at": "is.null", "order": "created_at.desc"}
    if user["role"] == "staff" or staff_id:
        params["staff_id"] = "eq." + (user["id"] if user["role"] == "staff" else str(staff_id))
    if category_id:
        params["category_id"] = "eq." + str(category_id)
    if payment:
        if payment not in ("Cash", "UPI"):
            raise HTTPException(400, "Invalid payment.")
        params["payment"] = "eq." + payment
    # Page explicitly so reports never silently stop at Supabase's row limit.
    result = []
    while True:
        batch = remote("/rest/v1/entries", token=token, params={**params, "limit": 500, "offset": len(result)})
        result.extend(batch)
        if len(batch) < 500:
            break
    return result


@app.post("/api/entries")
def create_entry(request: Request, body: Entry):
    token, user = identity(request)
    if user["role"] != "staff":
        raise HTTPException(403, "Only staff can record entries.")
    if not body.description.strip():
        raise HTTPException(400, "Service/item name is required.")
    data = body.model_dump(mode="json", exclude={"version"})
    data.update(staff_id=user["id"], description=body.description.strip())
    return remote("/rest/v1/entries", "POST", data, token=token)


@app.patch("/api/entries/{entry_id}")
def edit_entry(entry_id: UUID, request: Request, body: Entry):
    token, _ = identity(request)
    if not body.description.strip() or body.version is None:
        raise HTTPException(400, "Name and entry version required.")
    rows = remote("/rest/v1/entries", "PATCH", body.model_dump(mode="json", exclude={"version"}), token=token, params={"id": "eq." + str(entry_id), "version": "eq." + str(body.version), "deleted_at": "is.null"})
    if not rows:
        raise HTTPException(409, "Entry changed or cannot be edited. Refresh and try again.")
    return rows


@app.delete("/api/entries/{entry_id}")
def delete_entry(entry_id: UUID, request: Request, version: int):
    token, _ = identity(request)
    deleted = remote("/rest/v1/rpc/soft_delete_entry", "POST", {"entry_id": str(entry_id), "expected_version": version}, token=token)
    if not deleted:
        raise HTTPException(409, "Entry changed or cannot be deleted. Refresh and try again.")
    return {"ok": True}


@app.get("/api/activity")
def activity(request: Request, offset: int = 0):
    token, _ = admin(request)
    return remote("/rest/v1/activity", token=token, params={"select": "*", "order": "created_at.desc", "limit": 100, "offset": max(0, offset)})


@app.exception_handler(Exception)
async def unexpected(request, exc):
    return JSONResponse(status_code=500, content={"detail": "Something went wrong. Please retry; contact the administrator if it continues."})
