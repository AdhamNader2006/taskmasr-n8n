"""Public pages and applications: talent search, outcomes, freelancer and
company applications, and freelancer plans. Used by app.py."""
import re
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

UPLOADS = Path(__file__).resolve().parent.parent / "uploads"
MAX_PHOTO = 5 * 1024 * 1024
# Monthly and yearly prices in EGP. The free plan has no price.
PLANS = {"regular": {"month": 499}, "pro": {"month": 1399, "year": 13999}}
FEES = {"free": 10, "regular": 5, "pro": 1}  # percent of each job's total price
# The text of a brief that a job's search words are looked for in.
JOB = "(coalesce(b.category, '') || ' ' || coalesce(b.title, ''))"

SETUP = """
CREATE TABLE IF NOT EXISTS companies (id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL, registration_no TEXT, industry TEXT,
  contact_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT, hiring TEXT, details TEXT,
  status TEXT NOT NULL DEFAULT 'pending_review', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS subscriptions (id BIGSERIAL PRIMARY KEY, freelancer_id BIGINT NOT NULL, plan TEXT NOT NULL,
  period TEXT NOT NULL, amount NUMERIC(12,2) NOT NULL, status TEXT NOT NULL DEFAULT 'awaiting_payment',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ);
ALTER TABLE freelancers ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'free';
"""


class Company(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    registration_no: str = Field("", max_length=60)
    industry: str = Field("", max_length=120)
    contact_name: str = Field(min_length=2, max_length=120)
    email: str = Field(pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$", max_length=200)
    phone: str = Field("", max_length=30)
    hiring: str = Field("one", pattern="^(one|team)$")
    details: str = Field("", max_length=2000)


class Subscribe(BaseModel):
    plan: str = Field(pattern="^(regular|pro)$")
    period: str = Field("month", pattern="^(month|year)$")


class ApplicationCode(BaseModel):
    application_id: int
    code: str = Field(max_length=12)


def short_name(name: str) -> str:
    """Public display name: first name and last initial."""
    parts = (name or "").split()
    if not parts:
        return "Freelancer"
    return parts[0] + (f" {parts[-1][0]}." if len(parts) > 1 else "")


def pattern(keys: str) -> str:
    """A search pattern that finds any of the comma-separated words. No words finds everything."""
    words = [re.escape(word.strip()[:40]) for word in keys.split(",") if word.strip()][:60]
    latin = [word for word in words if word.isascii()]
    start = [r"\m(" + "|".join(latin) + ")"] if latin else []  # \m: only at the start of a word
    return "|".join(start + [word for word in words if not word.isascii()])


def save_photo(upload: UploadFile, label: str) -> str:
    data = upload.file.read(MAX_PHOTO + 1)
    if len(data) > MAX_PHOTO:
        raise ValueError(f"{label} is larger than 5 MB. Send a smaller picture")
    kind = "png" if data[:8] == b"\x89PNG\r\n\x1a\n" else "jpg" if data[:2] == b"\xff\xd8" else None
    if not kind:
        raise ValueError(f"{label} must be a JPG or PNG picture")
    UPLOADS.mkdir(exist_ok=True)
    name = f"{uuid.uuid4().hex}.{kind}"
    (UPLOADS / name).write_bytes(data)
    return name


def build(pool, query, n8n, signed_in, show_codes: bool, uploads_url: str, pay_to: str) -> APIRouter:
    router = APIRouter(prefix="/api")
    state = {"ready": False}

    def setup():
        """Create this file's own tables the first time they are needed."""
        if state["ready"] or not pool:
            return
        try:
            with pool.connection(timeout=5) as conn:
                conn.execute(SETUP)
            state["ready"] = True
        except Exception as exc:
            raise HTTPException(503, "The database is not ready. Run the workflow's setup first") from exc

    @router.get("/talent")
    def talent(q: str = "", keys: str = ""):
        """Freelancers by name or skill. With keys: only those who do that job, with their rating in it."""
        rows = query(
            "SELECT f.id, f.name, f.skills, f.on_time_rate, f.online, coalesce(j.rating, f.rating) AS rating, j.reviews "
            "FROM freelancers f CROSS JOIN LATERAL (SELECT round(avg(r.stars)::numeric, 1) AS rating, count(*) AS reviews "
            "FROM ratings r JOIN orders o ON o.id = r.order_id JOIN briefs b ON b.id = o.brief_id "
            f"WHERE r.freelancer_id = f.id AND {JOB} ~* %(keys)s) j "
            "WHERE (f.name ILIKE %(q)s OR coalesce(f.skills, '') ILIKE %(q)s) AND coalesce(f.skills, '') ~* %(keys)s "
            "ORDER BY f.online DESC, rating DESC NULLS LAST, f.id LIMIT 30",
            {"q": f"%{q.strip()[:60]}%", "keys": pattern(keys)},
        )
        return {"talent": [{**row, "name": short_name(row["name"])} for row in rows]}

    @router.get("/stats")
    def stats(keys: str = ""):
        """The site's numbers and latest reviews. With keys: for that kind of job only."""
        find = {"keys": pattern(keys)}
        done = f"SELECT o.id FROM orders o JOIN briefs b ON b.id = o.brief_id WHERE o.status = 'completed' AND {JOB} ~* %(keys)s"
        totals = query(
            "SELECT (SELECT count(*) FROM freelancers WHERE coalesce(skills, '') ~* %(keys)s) AS freelancers, "
            f"(SELECT count(*) FROM ({done}) d) AS completed, "
            f"(SELECT round(avg(stars)::numeric, 1) FROM ratings WHERE order_id IN ({done})) AS rating, "
            f"(SELECT count(*) FROM briefs b WHERE {JOB} ~* %(keys)s) AS briefs",
            find,
        )
        reviews = query(
            "SELECT r.stars, r.comment, b.category FROM ratings r JOIN orders o ON o.id = r.order_id JOIN briefs b ON b.id = o.brief_id "
            f"WHERE coalesce(r.comment, '') <> '' AND {JOB} ~* %(keys)s ORDER BY r.id DESC LIMIT 6",
            find,
        )
        return {**(totals[0] if totals else {}), "reviews": reviews}

    @router.post("/apply")
    def apply(
        name: str = Form(...), email: str = Form(...), phone: str = Form(...), age: str = Form(...),
        national_id: str = Form(...), address: str = Form(...), job: str = Form(""), skills: str = Form(...),
        portfolio_url: str = Form(...), linkedin_url: str = Form(""), payout_method: str = Form(...),
        payout_number: str = Form(...), payout_name: str = Form(...),
        id_photo: UploadFile = File(...), selfie: UploadFile = File(...), profile_photo: UploadFile = File(...),
    ):
        saved = []
        try:
            for upload, label in ((id_photo, "The ID photo"), (selfie, "The selfie with your ID"), (profile_photo, "The profile picture")):
                saved.append(save_photo(upload, label))
        except ValueError as problem:
            for name_ in saved:
                (UPLOADS / name_).unlink(missing_ok=True)
            return {"ok": False, "errors": [str(problem)]}
        links = [f"{uploads_url}/api/uploads/{name_}" for name_ in saved]
        reply = n8n("taskmasr-freelancer-apply", {
            "name": name, "email": email, "phone": phone, "age": age, "national_id": national_id, "address": address,
            "skills": ", ".join(part for part in (job.strip(), skills.strip()) if part), "portfolio_url": portfolio_url,
            "linkedin_url": linkedin_url, "payout_method": payout_method, "payout_number": payout_number,
            "payout_name": payout_name, "id_photo_url": links[0], "selfie_url": links[1], "profile_photo_url": links[2],
        })
        if not reply.get("ok"):
            for name_ in saved:
                (UPLOADS / name_).unlink(missing_ok=True)
        elif show_codes:
            row = query("SELECT email_code FROM applications WHERE id = %s", (int(reply["application_id"]),))
            reply["dev_code"] = row[0]["email_code"] if row else None
        return reply

    @router.post("/apply/verify")
    def apply_verify(body: ApplicationCode):
        return n8n("taskmasr-email-verify", {"application_id": body.application_id, "code": body.code.strip()})

    @router.get("/uploads/{name}")
    def uploaded(name: str):
        # Names are random and never listed. The workflow downloads the photos from here to check them.
        if not re.fullmatch(r"[0-9a-f]{32}\.(jpg|png)", name) or not (UPLOADS / name).is_file():
            raise HTTPException(404, "Not found")
        return FileResponse(UPLOADS / name)

    @router.post("/company")
    def company(body: Company):
        setup()
        row = query(
            "INSERT INTO companies (name, registration_no, industry, contact_name, email, phone, hiring, details) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING id",
            (body.name, body.registration_no, body.industry, body.contact_name, body.email.lower(), body.phone, body.hiring, body.details),
        )
        return {"ok": True, "company_id": row[0]["id"] if row else None}

    @router.post("/subscribe")
    def subscribe(body: Subscribe, user: dict = Depends(signed_in)):
        if user["role"] != "freelancer":
            raise HTTPException(403, "Plans are for freelancers. Sign in as a freelancer")
        amount = PLANS[body.plan].get(body.period)
        if not amount:
            return {"ok": False, "errors": ["This plan is billed by the month"]}
        setup()
        row = query(
            "INSERT INTO subscriptions (freelancer_id, plan, period, amount) VALUES (%s, %s, %s, %s) RETURNING id",
            (user["uid"], body.plan, body.period, amount),
        )
        code = f"S{row[0]['id']}" if row else "S"
        where = pay_to or "the TaskMasr payment number"
        return {
            "ok": True, "amount": amount, "fee": FEES[body.plan], "code": code, "pay_to": pay_to,
            "message": f"Send {amount:,} EGP to {where} and write {code} in the transfer note. Your plan starts when the team confirms the payment.",
        }

    return router
