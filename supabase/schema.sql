CREATE TABLE IF NOT EXISTS public.users (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    password_salt text NOT NULL,
    created_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS public.sessions (
    token text PRIMARY KEY,
    user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    expires_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS public.stickers (
    user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    slot_id text NOT NULL,
    media_type text NOT NULL,
    media bytea NOT NULL,
    updated_at bigint NOT NULL,
    PRIMARY KEY(user_id, slot_id)
);

CREATE TABLE IF NOT EXISTS public.share_links (
    token text PRIMARY KEY,
    user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    year integer NOT NULL,
    created_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS public.album_metadata (
    user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    year integer NOT NULL,
    recorded_by text NOT NULL DEFAULT '',
    recorded_date date,
    updated_at bigint NOT NULL,
    PRIMARY KEY(user_id, year)
);

CREATE TABLE IF NOT EXISTS public.album_publications (
    slug text PRIMARY KEY,
    user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    year integer NOT NULL,
    created_at bigint NOT NULL
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON public.sessions(user_id);
CREATE INDEX IF NOT EXISTS share_links_user_id_idx ON public.share_links(user_id);
CREATE INDEX IF NOT EXISTS album_publications_user_id_idx ON public.album_publications(user_id);
