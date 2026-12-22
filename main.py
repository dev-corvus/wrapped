import hashlib
import secrets
import sqlite3
import time
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent
DATABASE = BASE_DIR / "album.db"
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
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


with database() as connection:
    connection.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            password_salt TEXT NOT NULL,
            created_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            expires_at INTEGER NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        CREATE TABLE IF NOT EXISTS stickers (
            user_id INTEGER NOT NULL,
            slot_id TEXT NOT NULL,
            media_type TEXT NOT NULL,
            media BLOB NOT NULL,
            updated_at INTEGER NOT NULL,
            PRIMARY KEY(user_id, slot_id),
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        """
    )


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
            WHERE sessions.token = ?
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
            "INSERT INTO sessions(token, user_id, expires_at) VALUES (?, ?, ?)",
            (token, user_id, expires_at),
        )
    return token


def session_response(payload: dict, token: str):
    response = Response(content='{"ok":true}', media_type="application/json")
    response.set_cookie(
        SESSION_COOKIE,
        token,
        httponly=True,
        samesite="lax",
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
                "INSERT INTO users(email, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?)",
                (normalized_email, password_hash, salt, int(time.time())),
            )
            user_id = cursor.lastrowid
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    return session_response({"email": normalized_email}, create_session(user_id))


@app.post("/api/login")
async def login(email: str = Form(...), password: str = Form(...)):
    normalized_email = email.strip().lower()
    with database() as connection:
        user = connection.execute(
            "SELECT id, password_hash, password_salt FROM users WHERE email = ?",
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
            connection.execute("DELETE FROM sessions WHERE token = ?", (token,))
    response = Response(content='{"ok":true}', media_type="application/json")
    response.delete_cookie(SESSION_COOKIE)
    return response


@app.get("/api/me")
async def me(request: Request):
    user = current_user(request)
    return {"email": user["email"]}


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
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(user_id, slot_id) DO UPDATE SET
                media_type = excluded.media_type,
                media = excluded.media,
                updated_at = excluded.updated_at
            """,
            (user["id"], slot_id, file.content_type, contents, int(time.time())),
        )
    return {"ok": True}


@app.get("/api/stickers/{slot_id}")
async def get_sticker(request: Request, slot_id: str):
    user = current_user(request)
    with database() as connection:
        sticker = connection.execute(
            "SELECT media_type, media FROM stickers WHERE user_id = ? AND slot_id = ?",
            (user["id"], slot_id),
        ).fetchone()
    if not sticker:
        return Response(status_code=204)
    return Response(content=sticker["media"], media_type=sticker["media_type"])


app.mount("/", StaticFiles(directory=BASE_DIR / "docs", html=True), name="website")
