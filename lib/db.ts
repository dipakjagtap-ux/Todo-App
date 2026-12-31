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
  completed: boolean;
  created_at: Date;
}

const TODO_RETURNING_COLUMNS = "id, text, priority, completed, created_at";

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
          completed BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        ALTER TABLE todos
          ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'Medium';
        ALTER TABLE todos
          ADD COLUMN IF NOT EXISTS completed BOOLEAN NOT NULL DEFAULT FALSE;
        ALTER TABLE todos DROP COLUMN IF EXISTS due_date;
        ALTER TABLE todos DROP COLUMN IF EXISTS pinned;
        DO $$
        BEGIN
          IF EXISTS (
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'todos' AND column_name = 'deleted_at'
          ) THEN
            DELETE FROM todos WHERE deleted_at IS NOT NULL;
            ALTER TABLE todos DROP COLUMN deleted_at;
          END IF;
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
    completed: Boolean(row.completed),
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
  priority: TodoPriority = DEFAULT_TODO_PRIORITY,
  completed = false
): Promise<Todo> {
  const text = normalizeAndValidateTodoText(rawText);

  await ensureTodosTable();
  const result = await getPool().query<TodoRow>(
    `INSERT INTO todos (text, priority, completed) VALUES ($1, $2, $3) RETURNING ${TODO_RETURNING_COLUMNS}`,
    [text, priority, completed]
  );
  return mapTodoRow(result.rows[0]);
}

export async function updateTodo(
  id: string,
  updates: { completed?: boolean; priority?: TodoPriority }
): Promise<Todo | null> {
  await ensureTodosTable();

  const assignments: string[] = [];
  const values: Array<boolean | TodoPriority | string> = [];

  if (updates.completed !== undefined) {
    values.push(updates.completed);
    assignments.push(`completed = $${values.length}`);
  }

  if (updates.priority !== undefined) {
    values.push(updates.priority);
    assignments.push(`priority = $${values.length}`);
  }

  if (assignments.length === 0) {
    return null;
  }

  values.push(id);
  const result = await getPool().query<TodoRow>(
    `UPDATE todos SET ${assignments.join(", ")} WHERE id = $${values.length} RETURNING ${TODO_RETURNING_COLUMNS}`,
    values
  );

  if (result.rows.length === 0) {
    return null;
  }

  return mapTodoRow(result.rows[0]);
}

export async function deleteTodo(id: string): Promise<boolean> {
  await ensureTodosTable();
  const result = await getPool().query(
    "DELETE FROM todos WHERE id = $1 RETURNING id",
    [id]
  );
  return result.rows.length > 0;
}

export async function clearCompletedTodos(): Promise<number> {
  await ensureTodosTable();
  const result = await getPool().query(
    "DELETE FROM todos WHERE completed = TRUE RETURNING id"
  );
  return result.rows.length;
}
