CREATE TABLE IF NOT EXISTS todos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  text TEXT NOT NULL CHECK (char_length(btrim(text)) > 0),
  category TEXT NOT NULL DEFAULT 'Work'
    CONSTRAINT todos_category_check CHECK (category IN ('Work', 'Personal', 'Shopping')),
  due_date DATE NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
