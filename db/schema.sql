CREATE TABLE IF NOT EXISTS todos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  text TEXT NOT NULL CHECK (char_length(btrim(text)) > 0),
  priority TEXT NOT NULL DEFAULT 'Medium'
    CONSTRAINT todos_priority_check CHECK (priority IN ('Low', 'Medium', 'High')),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ DEFAULT NULL
);
