import os
import sqlite3
from pathlib import Path

import psycopg


ROOT = Path(__file__).resolve().parents[1]
SQLITE_PATH = ROOT / "album.db"
DATABASE_URL = os.environ.get("DATABASE_URL")


if not DATABASE_URL:
    raise RuntimeError("Set DATABASE_URL to your Supabase Postgres connection string.")

sqlite = sqlite3.connect(SQLITE_PATH)
sqlite.row_factory = sqlite3.Row

with sqlite, psycopg.connect(
    DATABASE_URL,
    prepare_threshold=None,
) as postgres:
    users = sqlite.execute(
        "SELECT id, email, password_hash, password_salt, created_at FROM users"
    ).fetchall()
    sessions = sqlite.execute(
        "SELECT token, user_id, expires_at FROM sessions"
    ).fetchall()
    stickers = sqlite.execute(
        "SELECT user_id, slot_id, media_type, media, updated_at FROM stickers"
    ).fetchall()

    with postgres.cursor() as cursor:
        for row in users:
            cursor.execute(
                """
                INSERT INTO users(id, email, password_hash, password_salt, created_at)
                OVERRIDING SYSTEM VALUE
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET
                    email = EXCLUDED.email,
                    password_hash = EXCLUDED.password_hash,
                    password_salt = EXCLUDED.password_salt,
                    created_at = EXCLUDED.created_at
                """,
                tuple(row),
            )
        for row in sessions:
            cursor.execute(
                """
                INSERT INTO sessions(token, user_id, expires_at)
                VALUES (%s, %s, %s)
                ON CONFLICT (token) DO UPDATE SET
                    user_id = EXCLUDED.user_id,
                    expires_at = EXCLUDED.expires_at
                """,
                tuple(row),
            )
        for row in stickers:
            cursor.execute(
                """
                INSERT INTO stickers(user_id, slot_id, media_type, media, updated_at)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (user_id, slot_id) DO UPDATE SET
                    media_type = EXCLUDED.media_type,
                    media = EXCLUDED.media,
                    updated_at = EXCLUDED.updated_at
                """,
                tuple(row),
            )
        cursor.execute(
            "SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE(MAX(id), 1), true) FROM users"
        )

print(
    f"Migrated {len(users)} users, {len(sessions)} sessions, "
    f"and {len(stickers)} stickers."
)
