import { Pool } from "pg";
import {
  DEFAULT_TODO_CATEGORY,
  MAX_TASK_LENGTH,
  TASK_LENGTH_ERROR,
} from "@/lib/constants";
import type { Todo, TodoCategory } from "@/types/todo";

interface TodoRow {
  id: string;
  text: string;
  category: TodoCategory;
  due_date: string | null;
  created_at: Date;
}

const TODO_RETURNING_COLUMNS =
  "id, text, category, TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date, created_at";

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
          category TEXT NOT NULL DEFAULT 'Work'
            CONSTRAINT todos_category_check CHECK (category IN ('Work', 'Personal', 'Shopping')),
          due_date DATE NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        ALTER TABLE todos
          ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Work';
        ALTER TABLE todos
          ADD COLUMN IF NOT EXISTS due_date DATE NULL;
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'todos_category_check'
          ) THEN
            ALTER TABLE todos
              ADD CONSTRAINT todos_category_check CHECK (category IN ('Work', 'Personal', 'Shopping'));
          END IF;
        END
        $$;
        ALTER TABLE todos DROP CONSTRAINT IF EXISTS todos_priority_check;
        ALTER TABLE todos DROP COLUMN IF EXISTS priority;
        ALTER TABLE todos DROP COLUMN IF EXISTS important;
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
    category: row.category,
    dueDate: row.due_date,
    createdAt: row.created_at.getTime(),
  };
}

export async function listTodos(): Promise<Todo[]> {
  await ensureTodosTable();
  const result = await getPool().query<TodoRow>(
    `SELECT ${TODO_RETURNING_COLUMNS} FROM todos ORDER BY created_at ASC, id ASC`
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
  category: TodoCategory = DEFAULT_TODO_CATEGORY,
  dueDate: string | null = null
): Promise<Todo> {
  const text = normalizeAndValidateTodoText(rawText);

  await ensureTodosTable();
  const result = await getPool().query<TodoRow>(
    `INSERT INTO todos (text, category, due_date) VALUES ($1, $2, $3) RETURNING ${TODO_RETURNING_COLUMNS}`,
    [text, category, dueDate]
  );
  return mapTodoRow(result.rows[0]);
}
