import { Pool } from "pg";
import { MAX_TASK_LENGTH, TASK_LENGTH_ERROR } from "@/lib/constants";
import type { Todo } from "@/types/todo";

interface TodoRow {
  id: string;
  text: string;
  created_at: Date;
}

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
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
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
    createdAt: row.created_at.getTime(),
  };
}

export async function listTodos(): Promise<Todo[]> {
  await ensureTodosTable();
  const result = await getPool().query<TodoRow>(
    "SELECT id, text, created_at FROM todos ORDER BY created_at ASC, id ASC"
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

export async function createTodo(rawText: string): Promise<Todo> {
  const text = normalizeAndValidateTodoText(rawText);

  await ensureTodosTable();
  const result = await getPool().query<TodoRow>(
    "INSERT INTO todos (text) VALUES ($1) RETURNING id, text, created_at",
    [text]
  );
  return mapTodoRow(result.rows[0]);
}

export async function updateTodo(
  id: string,
  rawText: string
): Promise<Todo | null> {
  const text = normalizeAndValidateTodoText(rawText);

  await ensureTodosTable();
  const result = await getPool().query<TodoRow>(
    "UPDATE todos SET text = $1 WHERE id = $2 RETURNING id, text, created_at",
    [text, id]
  );

  if (result.rows.length === 0) {
    return null;
  }

  return mapTodoRow(result.rows[0]);
}
