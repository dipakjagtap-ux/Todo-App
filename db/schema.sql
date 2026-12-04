CREATE TABLE IF NOT EXISTS todos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  text TEXT NOT NULL CHECK (char_length(btrim(text)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
