import hashlib
import os
import secrets
import time
from datetime import date
from pathlib import Path

import psycopg
from psycopg.errors import UniqueViolation
from psycopg.rows import dict_row
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent
DATABASE_URL = os.environ.get("DATABASE_URL")
SESSION_COOKIE = "memory_album_session"
MAX_UPLOAD_BYTES = 25 * 1024 * 1024

app = FastAPI(title="Memory Album")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def database():
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is required. Configure it with your Supabase Postgres connection string.")
    connection = psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row,
        prepare_threshold=None,
    )
    return connection


def hash_password(password: str, salt: str):
    return hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), 120000
    ).hex()


def current_user(request: Request):
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Login required")
    with database() as connection:
        row = connection.execute(
            """
            SELECT users.id, users.email
            FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token = %s
            """,
            (token,),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="Session expired")
    return row


def create_session(user_id: int):
    token = secrets.token_urlsafe(32)
    expires_at = 0
    with database() as connection:
        connection.execute(
            "INSERT INTO sessions(token, user_id, expires_at) VALUES (%s, %s, %s)",
            (token, user_id, expires_at),
        )
    return token


def create_share_link(user_id: int, year: int):
    token = secrets.token_urlsafe(24)
    with database() as connection:
        connection.execute(
            """
            INSERT INTO share_links(token, user_id, year, created_at)
            VALUES (%s, %s, %s, %s)
            """,
            (token, user_id, year, int(time.time())),
        )
    return token


def validate_slug(slug: str):
    if not slug or len(slug) > 120 or not all(
        character.islower() or character.isdigit() or character == "-"
        for character in slug
    ):
        raise HTTPException(status_code=400, detail="Invalid album link.")


def session_response(payload: dict, token: str):
    response = Response(content='{"ok":true}', media_type="application/json")
    response.set_cookie(
        SESSION_COOKIE,
        token,
        httponly=True,
        samesite="lax",
        secure=bool(os.environ.get("VERCEL")),
    )
    return response


@app.post("/api/signup")
async def signup(email: str = Form(...), password: str = Form(...)):
    normalized_email = email.strip().lower()
    if "@" not in normalized_email or len(password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Use a valid email and a password with at least 8 characters.",
        )
    salt = secrets.token_hex(16)
    password_hash = hash_password(password, salt)
    try:
        with database() as connection:
            cursor = connection.execute(
                """
                INSERT INTO users(email, password_hash, password_salt, created_at)
                VALUES (%s, %s, %s, %s)
                RETURNING id
                """,
                (normalized_email, password_hash, salt, int(time.time())),
            )
            user_id = cursor.fetchone()["id"]
    except UniqueViolation:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    return session_response({"email": normalized_email}, create_session(user_id))


@app.post("/api/login")
async def login(email: str = Form(...), password: str = Form(...)):
    normalized_email = email.strip().lower()
    with database() as connection:
        user = connection.execute(
            "SELECT id, password_hash, password_salt FROM users WHERE email = %s",
            (normalized_email,),
        ).fetchone()
    if not user or hash_password(password, user["password_salt"]) != user["password_hash"]:
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    return session_response({"email": normalized_email}, create_session(user["id"]))


@app.post("/api/logout")
async def logout(request: Request):
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        with database() as connection:
            connection.execute("DELETE FROM sessions WHERE token = %s", (token,))
    response = Response(content='{"ok":true}', media_type="application/json")
    response.delete_cookie(
        SESSION_COOKIE,
        secure=bool(os.environ.get("VERCEL")),
        samesite="lax",
    )
    return response


@app.get("/api/me")
async def me(request: Request):
    user = current_user(request)
    return {"email": user["email"]}


@app.post("/api/share")
async def create_share(
    request: Request,
    year: int = Form(...),
    slug: str = Form(...),
    recorded_by: str = Form(""),
    recorded_date: str = Form(""),
):
    user = current_user(request)
    if year < 1900 or year > 9999:
        raise HTTPException(status_code=400, detail="Invalid year.")
    validate_slug(slug)
    expected_slug = f"{slug.rsplit('-', 1)[0]}-{year}"
    if slug != expected_slug:
        raise HTTPException(status_code=400, detail="Album link does not match the selected year.")
    if recorded_date:
        try:
            date.fromisoformat(recorded_date)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid recorded date.")
    now = int(time.time())
    with database() as connection:
        connection.execute(
            """
            INSERT INTO album_metadata(user_id, year, recorded_by, recorded_date, updated_at)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT(user_id, year) DO UPDATE SET
                recorded_by = EXCLUDED.recorded_by,
                recorded_date = EXCLUDED.recorded_date,
                updated_at = EXCLUDED.updated_at
            """,
            (user["id"], year, recorded_by.strip()[:80], recorded_date or None, now),
        )
        cursor = connection.execute(
            """
            INSERT INTO album_publications(slug, user_id, year, created_at)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT(slug) DO UPDATE SET
                user_id = EXCLUDED.user_id,
                year = EXCLUDED.year
            WHERE album_publications.user_id = EXCLUDED.user_id
            """,
            (slug, user["id"], year, now),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=409, detail="This album link belongs to another account.")
    return {"token": create_share_link(user["id"], year), "slug": slug}


@app.get("/api/share/{token}")
async def get_share(token: str):
    with database() as connection:
        share = connection.execute(
            """
            SELECT share_links.year, album_metadata.recorded_by, album_metadata.recorded_date
            FROM share_links
            LEFT JOIN album_metadata
              ON album_metadata.user_id = share_links.user_id
             AND album_metadata.year = share_links.year
            WHERE share_links.token = %s
            """,
            (token,),
        ).fetchone()
    if not share:
        raise HTTPException(status_code=404, detail="Shared album not found.")
    return {
        "year": share["year"],
        "recorded_by": share["recorded_by"] or "",
        "recorded_date": share["recorded_date"].isoformat() if share["recorded_date"] else "",
    }


@app.get("/api/public/{slug}")
async def get_public_album(slug: str):
    validate_slug(slug)
    with database() as connection:
        album = connection.execute(
            """
            SELECT album_publications.year, album_metadata.recorded_by,
                   album_metadata.recorded_date
            FROM album_publications
            LEFT JOIN album_metadata
              ON album_metadata.user_id = album_publications.user_id
             AND album_metadata.year = album_publications.year
            WHERE album_publications.slug = %s
            """,
            (slug,),
        ).fetchone()
    if not album:
        raise HTTPException(status_code=404, detail="Published album not found.")
    return {
        "year": album["year"],
        "recorded_by": album["recorded_by"] or "",
        "recorded_date": album["recorded_date"].isoformat() if album["recorded_date"] else "",
    }


@app.get("/api/public/{slug}/{slot_id}")
async def get_public_sticker(slug: str, slot_id: str):
    validate_slug(slug)
    with database() as connection:
        album = connection.execute(
            "SELECT user_id, year FROM album_publications WHERE slug = %s",
            (slug,),
        ).fetchone()
        if not album:
            raise HTTPException(status_code=404, detail="Published album not found.")
        year = album["year"]
        if slot_id != f"{year}:year-icon" and not slot_id.startswith(f"{year}:"):
            raise HTTPException(status_code=404, detail="Sticker not found.")
        sticker = connection.execute(
            "SELECT media_type, media FROM stickers WHERE user_id = %s AND slot_id = %s",
            (album["user_id"], slot_id),
        ).fetchone()
    if not sticker:
        return Response(status_code=204)
    return Response(content=sticker["media"], media_type=sticker["media_type"])


@app.get("/api/shared/{token}/{slot_id}")
async def get_shared_sticker(token: str, slot_id: str):
    with database() as connection:
        share = connection.execute(
            "SELECT user_id, year FROM share_links WHERE token = %s",
            (token,),
        ).fetchone()
        if not share:
            raise HTTPException(status_code=404, detail="Shared album not found.")
        year = share["year"]
        if slot_id != f"{year}:year-icon" and not slot_id.startswith(f"{year}:"):
            raise HTTPException(status_code=404, detail="Sticker not found.")
        sticker = connection.execute(
            "SELECT media_type, media FROM stickers WHERE user_id = %s AND slot_id = %s",
            (share["user_id"], slot_id),
        ).fetchone()
        if not sticker and slot_id.startswith("2026:sticker-"):
            sticker = connection.execute(
                "SELECT media_type, media FROM stickers WHERE user_id = %s AND slot_id = %s",
                (share["user_id"], slot_id.split(":", 1)[1]),
            ).fetchone()
    if not sticker:
        return Response(status_code=204)
    return Response(content=sticker["media"], media_type=sticker["media_type"])


@app.get("/api/years")
async def get_years(request: Request):
    user = current_user(request)
    with database() as connection:
        rows = connection.execute(
            "SELECT slot_id FROM stickers WHERE user_id = %s",
            (user["id"],),
        ).fetchall()
    years = set()
    for row in rows:
        slot_id = row["slot_id"]
        if ":" in slot_id:
            year = slot_id.split(":", 1)[0]
            if year.isdigit():
                years.add(int(year))
        elif slot_id.startswith("sticker-"):
            years.add(2026)
    return {"years": sorted(years)}


@app.get("/api/albums/{year}")
async def get_album_metadata(request: Request, year: int):
    user = current_user(request)
    with database() as connection:
        metadata = connection.execute(
            "SELECT recorded_by, recorded_date FROM album_metadata WHERE user_id = %s AND year = %s",
            (user["id"], year),
        ).fetchone()
    return {
        "recorded_by": metadata["recorded_by"] if metadata else "",
        "recorded_date": metadata["recorded_date"].isoformat() if metadata and metadata["recorded_date"] else "",
    }


@app.put("/api/albums/{year}")
async def update_album_metadata(
    request: Request,
    year: int,
    recorded_by: str = Form(""),
    recorded_date: str = Form(""),
):
    user = current_user(request)
    if year < 1900 or year > 9999:
        raise HTTPException(status_code=400, detail="Invalid year.")
    if recorded_date:
        try:
            date.fromisoformat(recorded_date)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid recorded date.")
    with database() as connection:
        connection.execute(
            """
            INSERT INTO album_metadata(user_id, year, recorded_by, recorded_date, updated_at)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT(user_id, year) DO UPDATE SET
                recorded_by = EXCLUDED.recorded_by,
                recorded_date = EXCLUDED.recorded_date,
                updated_at = EXCLUDED.updated_at
            """,
            (user["id"], year, recorded_by.strip()[:80], recorded_date or None, int(time.time())),
        )
    return {"ok": True}


@app.put("/api/stickers/{slot_id}")
async def upload_sticker(request: Request, slot_id: str, file: UploadFile = File(...)):
    user = current_user(request)
    contents = await file.read()
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="The file exceeds 25 MB.")
    if not file.content_type or not (
        file.content_type.startswith("image/")
        or file.content_type.startswith("video/")
    ):
        raise HTTPException(status_code=415, detail="Only images and videos are supported.")
    with database() as connection:
        connection.execute(
            """
            INSERT INTO stickers(user_id, slot_id, media_type, media, updated_at)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT(user_id, slot_id) DO UPDATE SET
                media_type = EXCLUDED.media_type,
                media = EXCLUDED.media,
                updated_at = EXCLUDED.updated_at
            """,
            (user["id"], slot_id, file.content_type, contents, int(time.time())),
        )
    return {"ok": True}


@app.get("/api/stickers/{slot_id}")
async def get_sticker(request: Request, slot_id: str):
    user = current_user(request)
    with database() as connection:
        sticker = connection.execute(
            "SELECT media_type, media FROM stickers WHERE user_id = %s AND slot_id = %s",
            (user["id"], slot_id),
        ).fetchone()
        if not sticker and slot_id.startswith("2026:sticker-"):
            sticker = connection.execute(
                "SELECT media_type, media FROM stickers WHERE user_id = %s AND slot_id = %s",
                (user["id"], slot_id.split(":", 1)[1]),
            ).fetchone()
    if not sticker:
        return Response(status_code=204)
    return Response(content=sticker["media"], media_type=sticker["media_type"])


app.mount("/", StaticFiles(directory=BASE_DIR / "docs", html=True), name="website")
