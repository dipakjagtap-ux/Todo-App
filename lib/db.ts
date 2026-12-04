import { Pool } from "pg";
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

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL environment variable is not set. Configure it in .env.local."
    );
  }
  return url;
}

export function getPool(): Pool {
  if (!globalForPg.__pgPool) {
    globalForPg.__pgPool = new Pool({
      connectionString: getDatabaseUrl(),
    });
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

export async function createTodo(rawText: string): Promise<Todo> {
  const text = rawText.trim();
  if (!text) {
    throw new Error("Task text cannot be empty.");
  }

  await ensureTodosTable();
  const result = await getPool().query<TodoRow>(
    "INSERT INTO todos (text) VALUES ($1) RETURNING id, text, created_at",
    [text]
  );
  return mapTodoRow(result.rows[0]);
}
