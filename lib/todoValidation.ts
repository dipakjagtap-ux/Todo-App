import { NextResponse } from "next/server";
import {
  DEFAULT_TODO_PRIORITY,
  TASK_LENGTH_ERROR,
  TODO_PRIORITIES,
} from "@/lib/constants";
import type { TodoPriority } from "@/types/todo";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function isValidTodoPriority(value: unknown): value is TodoPriority {
  return (
    typeof value === "string" &&
    (TODO_PRIORITIES as readonly string[]).includes(value)
  );
}

async function parseJsonObject(
  request: Request
): Promise<
  { data: Record<string, unknown> } | { errorResponse: NextResponse }
> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      errorResponse: NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      ),
    };
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 }
      ),
    };
  }

  return { data: body as Record<string, unknown> };
}

interface ParseCreateTodoOptions {
  maxLength?: number;
}

export async function parseCreateTodoBody(
  request: Request,
  options?: ParseCreateTodoOptions
): Promise<
  | { text: string; priority: TodoPriority; completed: boolean }
  | { errorResponse: NextResponse }
> {
  const parsed = await parseJsonObject(request);
  if ("errorResponse" in parsed) {
    return parsed;
  }

  const {
    text: rawText,
    priority: rawPriority,
    completed: rawCompleted,
  } = parsed.data;

  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return {
      errorResponse: NextResponse.json(
        { error: "Task text must be a non-empty string." },
        { status: 400 }
      ),
    };
  }

  const trimmed = rawText.trim();

  if (options?.maxLength !== undefined && trimmed.length > options.maxLength) {
    return {
      errorResponse: NextResponse.json(
        { error: TASK_LENGTH_ERROR },
        { status: 400 }
      ),
    };
  }

  if (rawPriority !== undefined && !isValidTodoPriority(rawPriority)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Priority must be Low, Medium, or High." },
        { status: 400 }
      ),
    };
  }

  if (rawCompleted !== undefined && typeof rawCompleted !== "boolean") {
    return {
      errorResponse: NextResponse.json(
        { error: "Completed must be a boolean." },
        { status: 400 }
      ),
    };
  }

  return {
    text: trimmed,
    priority:
      rawPriority !== undefined ? rawPriority : DEFAULT_TODO_PRIORITY,
    completed: rawCompleted ?? false,
  };
}

export async function parseUpdateTodoBody(
  request: Request
): Promise<
  | { completed?: boolean; priority?: TodoPriority; deleted?: boolean }
  | { errorResponse: NextResponse }
> {
  const parsed = await parseJsonObject(request);
  if ("errorResponse" in parsed) {
    return parsed;
  }

  const { completed, priority, deleted } = parsed.data;

  if (
    completed === undefined &&
    priority === undefined &&
    deleted === undefined
  ) {
    return {
      errorResponse: NextResponse.json(
        { error: "At least one of completed, priority, or deleted is required." },
        { status: 400 }
      ),
    };
  }

  if (completed !== undefined && typeof completed !== "boolean") {
    return {
      errorResponse: NextResponse.json(
        { error: "Completed must be a boolean." },
        { status: 400 }
      ),
    };
  }

  if (priority !== undefined && !isValidTodoPriority(priority)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Priority must be Low, Medium, or High." },
        { status: 400 }
      ),
    };
  }

  if (deleted !== undefined && typeof deleted !== "boolean") {
    return {
      errorResponse: NextResponse.json(
        { error: "Deleted must be a boolean." },
        { status: 400 }
      ),
    };
  }

  return {
    ...(completed !== undefined ? { completed } : {}),
    ...(priority !== undefined ? { priority } : {}),
    ...(deleted !== undefined ? { deleted } : {}),
  };
}
