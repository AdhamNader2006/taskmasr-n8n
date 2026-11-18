"""TaskMasr site backend.

A thin layer in front of the n8n workflow. The browser never talks to n8n:
this app keeps the signed-in session, adds the webhook secret, and calls the
workflow. Lists (jobs, offers, chat history) are read straight from PostgreSQL.
"""
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
import jwt
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

N8N_URL = os.getenv("N8N_URL", "http://localhost:5678").rstrip("/")
N8N_SECRET = os.getenv("N8N_SECRET", "")
SESSION_SECRET = os.getenv("SESSION_SECRET", "")
DATABASE_URL = os.getenv("DATABASE_URL", "")
# While the email nodes are off in n8n, codes exist only in the database.
# With this on, the site shows the code on screen. Turn it off before launch.
DEV_SHOW_CODES = os.getenv("DEV_SHOW_CODES", "false").lower() == "true"
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
COOKIE = "taskmasr_session"
WEEK = 7 * 24 * 3600

if len(SESSION_SECRET) < 32:
    raise SystemExit("Set SESSION_SECRET in .env to a random text of at least 32 characters")

pool = (
    ConnectionPool(DATABASE_URL, min_size=1, max_size=5, open=False, kwargs={"row_factory": dict_row})
    if DATABASE_URL
    else None
)
http = httpx.Client(timeout=90)


@asynccontextmanager
async def lifespan(_: FastAPI):
    if pool:
        pool.open()
    yield
    if pool:
        pool.close()
    http.close()


app = FastAPI(title="TaskMasr", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


# ---------- helpers ----------

def query(sql: str, params: tuple = ()) -> list[dict]:
    """Read rows from PostgreSQL. Returns [] when no database is configured."""
    if not pool:
        return []
    try:
        with pool.connection(timeout=5) as conn:
            return conn.execute(sql, params).fetchall()
    except Exception as exc:
        raise HTTPException(503, "The database is not reachable") from exc


def n8n(path: str, body: dict) -> dict:
    """Call one workflow webhook with the shared secret and return its JSON reply."""
    try:
        reply = http.post(f"{N8N_URL}/webhook/{path}", json=body, headers={"X-TaskMasr-Secret": N8N_SECRET})
    except httpx.HTTPError as exc:
        raise HTTPException(502, "The workflow server is not reachable") from exc
    if reply.status_code == 403:
        raise HTTPException(502, "The workflow refused the secret. Check N8N_SECRET in .env")
    if reply.status_code >= 400:
        raise HTTPException(502, "The workflow returned an error")
    try:
        return reply.json()
    except ValueError:
        return {}


def start_session(response: Response, role: str, user_id, name: str) -> None:
    token = jwt.encode(
        {"role": role, "uid": int(user_id), "name": name, "exp": int(time.time()) + WEEK},
        SESSION_SECRET,
        algorithm="HS256",
    )
    response.set_cookie(COOKIE, token, max_age=WEEK, httponly=True, samesite="lax", secure=COOKIE_SECURE)


def session(request: Request) -> dict | None:
    token = request.cookies.get(COOKIE)
    if not token:
        return None
    try:
        return jwt.decode(token, SESSION_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None


def signed_in(request: Request) -> dict:
    user = session(request)
    if not user:
        raise HTTPException(401, "Sign in first")
    return user


def client(user: dict = Depends(signed_in)) -> dict:
    if user["role"] != "client":
        raise HTTPException(403, "This page is for clients")
    return user


# ---------- request bodies ----------

class SignUp(BaseModel):
    name: str = Field(max_length=120)
    email: str = Field(max_length=200)
    phone: str = Field("", max_length=30)


class SignUpCode(BaseModel):
    client_id: int
    code: str = Field(max_length=12)


class Login(BaseModel):
    email: str = Field(max_length=200)
    role: str = Field(pattern="^(client|freelancer)$")


class LoginCode(Login):
    code: str = Field(max_length=12)


class Message(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


class HelpMessage(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    session_id: str = Field("", max_length=80)


# ---------- accounts ----------

@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/me")
def me(request: Request):
    user = session(request)
    return {"signed_in": bool(user), "role": user and user["role"], "name": user and user["name"]}


@app.post("/api/signup")
def signup(body: SignUp):
    reply = n8n("taskmasr-client-signup", body.model_dump())
    if reply.get("ok") and DEV_SHOW_CODES:
        row = query("SELECT email_code FROM clients WHERE id = %s", (int(reply["client_id"]),))
        reply["dev_code"] = row[0]["email_code"] if row else None
    return reply


@app.post("/api/signup/verify")
def signup_verify(body: SignUpCode, response: Response):
    reply = n8n("taskmasr-client-verify", {"client_id": body.client_id, "code": body.code.strip()})
    if reply.get("ok"):
        row = query("SELECT name FROM clients WHERE id = %s", (body.client_id,))
        name = row[0]["name"] if row else ""
        start_session(response, "client", body.client_id, name)
        reply.update(role="client", name=name)
    return reply


@app.post("/api/login")
def login(body: Login):
    reply = n8n("taskmasr-login-request", {"email": body.email.strip(), "role": body.role})
    if reply.get("ok") and DEV_SHOW_CODES:
        table = "clients" if body.role == "client" else "freelancers"
        row = query(
            f"SELECT login_code FROM {table} WHERE lower(email) = lower(%s) AND login_code IS NOT NULL",
            (body.email.strip(),),
        )
        reply["dev_code"] = row[0]["login_code"] if row else None
    return reply


@app.post("/api/login/verify")
def login_verify(body: LoginCode, response: Response):
    reply = n8n("taskmasr-login-verify", {"email": body.email.strip(), "role": body.role, "code": body.code.strip()})
    if reply.get("ok"):
        start_session(response, reply["role"], reply["user_id"], reply.get("name") or "")
    return reply


@app.post("/api/logout")
def logout(response: Response):
    response.delete_cookie(COOKIE)
    return {"ok": True}


# ---------- intake chat and jobs (clients) ----------

def intake_session(client_id: int) -> str:
    """The same key the workflow uses: one conversation per job."""
    row = query("SELECT count(*) AS n FROM briefs WHERE client_id = %s", (client_id,))
    return f"intake-{client_id}-{(row[0]['n'] if row else 0) + 1}"


def message_text(content) -> str:
    if isinstance(content, list):
        return "".join(part.get("text", "") for part in content if isinstance(part, dict))
    return str(content or "")


@app.get("/api/intake")
def intake_history(user: dict = Depends(client)):
    """The conversation for the job in progress, so it continues on any device."""
    try:
        rows = query(
            "SELECT message FROM n8n_chat_histories WHERE session_id = %s ORDER BY id",
            (intake_session(user["uid"]),),
        )
    except HTTPException:
        rows = []  # the memory table does not exist until the first chat
    return {
        "messages": [
            {"from": "me" if r["message"].get("type") == "human" else "assistant", "text": message_text(r["message"].get("content"))}
            for r in rows
        ]
    }


@app.post("/api/intake")
def intake(body: Message, user: dict = Depends(client)):
    return n8n("taskmasr-intake", {"client_id": user["uid"], "text": body.text})


JOBS_SQL = """
SELECT b.id, b.title, b.category, b.deadline, b.budget, b.created_at,
       COALESCE((
         SELECT json_agg(json_build_object(
                  'match_id', m.id, 'freelancer', m.freelancer_name, 'rating', f.rating,
                  'status', m.status, 'price', m.price, 'delivery_days', m.delivery_days) ORDER BY m.id)
         FROM matches m LEFT JOIN freelancers f ON f.id = m.freelancer_id
         WHERE m.brief_id = b.id AND m.status IN ('waiting_quote', 'quoted', 'accepted')
       ), '[]'::json) AS offers
FROM briefs b
WHERE b.client_id = %s
ORDER BY b.id DESC
LIMIT 20
"""


@app.get("/api/jobs")
def jobs(user: dict = Depends(client)):
    return {"jobs": query(JOBS_SQL, (user["uid"],))}


# ---------- help chat (anyone) ----------

@app.post("/api/help")
def help_chat(body: HelpMessage, request: Request):
    user = session(request) or {}
    return n8n(
        "taskmasr-support",
        {"text": body.text, "role": user.get("role", "guest"), "user_id": user.get("uid", ""), "session_id": body.session_id},
    )


# ---------- public pages, applications and plans (public.py) ----------

import public  # noqa: E402

app.include_router(public.build(
    pool, query, n8n, signed_in, DEV_SHOW_CODES,
    os.getenv("UPLOADS_URL", "http://host.docker.internal:8000").rstrip("/"), os.getenv("PAY_TO", ""),
))


# ---------- the built website ----------

DIST = ROOT / "frontend" / "dist"
if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def page(path: str):
        if path.startswith("api/"):
            raise HTTPException(404, "Not found")
        file = (DIST / path).resolve()
        return FileResponse(file if file.is_file() and DIST in file.parents else DIST / "index.html")
