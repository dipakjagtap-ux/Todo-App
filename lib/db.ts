import { Pool } from "pg";
import {
  DEFAULT_TODO_PRIORITY,
  MAX_TASK_LENGTH,
  TASK_LENGTH_ERROR,
} from "@/lib/constants";
import type { Todo, TodoPriority } from "@/types/todo";

interface TodoRow {
  id: string;
  text: string;
  priority: TodoPriority;
  due_date: string | null;
  pinned: boolean;
  created_at: Date;
}

const TODO_RETURNING_COLUMNS =
  "id, text, priority, TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date, pinned, created_at";

const globalForPg = globalThis as typeof globalThis & {
  __pgPool?: Pool;
  __pgSchemaPromise?: Promise<void>;
};

function getDbConfig() {
  const port = Number(process.env.DB_PORT ?? 5432);

  return {
    host: process.env.DB_HOST ?? "localhost",
    port: Number.isFinite(port) ? port : 5432,
    database: process.env.DB_NAME ?? "todo_app",
    user: process.env.DB_USER ?? "postgres",
    password: process.env.DB_PASSWORD ?? "postgres",
  };
}

export function getPool(): Pool {
  if (!globalForPg.__pgPool) {
    globalForPg.__pgPool = new Pool(getDbConfig());
  }
  return globalForPg.__pgPool;
}

async function ensureTodosTable(): Promise<void> {
  if (!globalForPg.__pgSchemaPromise) {
    globalForPg.__pgSchemaPromise = getPool()
      .query(`
        CREATE TABLE IF NOT EXISTS todos (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          text TEXT NOT NULL CHECK (char_length(btrim(text)) > 0),
          priority TEXT NOT NULL DEFAULT 'Medium'
            CONSTRAINT todos_priority_check CHECK (priority IN ('Low', 'Medium', 'High')),
          due_date DATE NULL,
          pinned BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        ALTER TABLE todos
          ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'Medium';
        ALTER TABLE todos
          ADD COLUMN IF NOT EXISTS due_date DATE NULL;
        ALTER TABLE todos
          ADD COLUMN IF NOT EXISTS pinned BOOLEAN NOT NULL DEFAULT FALSE;
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'todos_priority_check'
          ) THEN
            ALTER TABLE todos
              ADD CONSTRAINT todos_priority_check CHECK (priority IN ('Low', 'Medium', 'High'));
          END IF;
          IF EXISTS (
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'todos' AND column_name = 'important'
          ) THEN
            UPDATE todos SET priority = 'High' WHERE important = TRUE;
            ALTER TABLE todos DROP COLUMN important;
          END IF;
        END
        $$;
      `)
      .then(() => undefined)
      .catch((error) => {
        globalForPg.__pgSchemaPromise = undefined;
        throw error;
      });
  }
  return globalForPg.__pgSchemaPromise;
}

function mapTodoRow(row: TodoRow): Todo {
  return {
    id: row.id,
    text: row.text,
    priority: row.priority,
    dueDate: row.due_date,
    pinned: row.pinned,
    createdAt: row.created_at.getTime(),
  };
}

export async function listTodos(): Promise<Todo[]> {
  await ensureTodosTable();
  const result = await getPool().query<TodoRow>(
    `SELECT ${TODO_RETURNING_COLUMNS} FROM todos ORDER BY pinned DESC, created_at ASC, id ASC`
  );
  return result.rows.map(mapTodoRow);
}

function normalizeAndValidateTodoText(rawText: string): string {
  const text = rawText.trim();
  if (!text) {
    throw new Error("Task text cannot be empty.");
  }
  if (text.length > MAX_TASK_LENGTH) {
    throw new Error(TASK_LENGTH_ERROR);
  }
  return text;
}

export async function createTodo(
  rawText: string,
  priority: TodoPriority = DEFAULT_TODO_PRIORITY,
  dueDate: string | null = null,
  pinned = false
): Promise<Todo> {
  const text = normalizeAndValidateTodoText(rawText);

  await ensureTodosTable();
  const result = await getPool().query<TodoRow>(
    `INSERT INTO todos (text, priority, due_date, pinned) VALUES ($1, $2, $3, $4) RETURNING ${TODO_RETURNING_COLUMNS}`,
    [text, priority, dueDate, pinned]
  );
  return mapTodoRow(result.rows[0]);
}

export async function updateTodoFields(
  id: string,
  updates: { priority?: TodoPriority; pinned?: boolean }
): Promise<Todo | null> {
  const setClauses: string[] = [];
  const values: unknown[] = [];

  if (updates.priority !== undefined) {
    values.push(updates.priority);
    setClauses.push(`priority = $${values.length}`);
  }
  if (updates.pinned !== undefined) {
    values.push(updates.pinned);
    setClauses.push(`pinned = $${values.length}`);
  }

  if (setClauses.length === 0) {
    throw new Error("At least one field must be provided.");
  }

  await ensureTodosTable();
  values.push(id);
  const result = await getPool().query<TodoRow>(
    `UPDATE todos SET ${setClauses.join(", ")} WHERE id = $${values.length} RETURNING ${TODO_RETURNING_COLUMNS}`,
    values
  );

  if (result.rows.length === 0) {
    return null;
  }

  return mapTodoRow(result.rows[0]);
}
