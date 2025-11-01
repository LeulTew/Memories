CREATE TABLE albums (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc',
    now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc',
    now())
);