import { NextResponse } from "next/server";
import {
  DEFAULT_TODO_PRIORITY,
  TASK_LENGTH_ERROR,
  TODO_PRIORITIES,
} from "@/lib/constants";
import type { TodoPriority } from "@/types/todo";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DUE_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function isValidTodoPriority(value: unknown): value is TodoPriority {
  return (
    typeof value === "string" &&
    (TODO_PRIORITIES as readonly string[]).includes(value)
  );
}

function isValidDueDate(value: string): boolean {
  if (!DUE_DATE_REGEX.test(value)) {
    return false;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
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
  | {
      text: string;
      priority: TodoPriority;
      dueDate: string | null;
      pinned: boolean;
    }
  | { errorResponse: NextResponse }
> {
  const parsed = await parseJsonObject(request);
  if ("errorResponse" in parsed) {
    return parsed;
  }

  const {
    text: rawText,
    priority: rawPriority,
    dueDate: rawDueDate,
    pinned: rawPinned,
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

  let dueDate: string | null = null;
  if (rawDueDate !== undefined && rawDueDate !== null && rawDueDate !== "") {
    if (typeof rawDueDate !== "string" || !isValidDueDate(rawDueDate)) {
      return {
        errorResponse: NextResponse.json(
          { error: "Due date must be a valid YYYY-MM-DD date." },
          { status: 400 }
        ),
      };
    }
    dueDate = rawDueDate;
  }

  if (rawPinned !== undefined && typeof rawPinned !== "boolean") {
    return {
      errorResponse: NextResponse.json(
        { error: "Field 'pinned' must be a boolean." },
        { status: 400 }
      ),
    };
  }

  return {
    text: trimmed,
    priority:
      rawPriority !== undefined ? rawPriority : DEFAULT_TODO_PRIORITY,
    dueDate,
    pinned: rawPinned ?? false,
  };
}

export async function parsePatchTodoBody(
  request: Request
): Promise<
  | { priority?: TodoPriority; pinned?: boolean }
  | { errorResponse: NextResponse }
> {
  const parsed = await parseJsonObject(request);
  if ("errorResponse" in parsed) {
    return parsed;
  }

  const { priority: rawPriority, pinned: rawPinned } = parsed.data;

  if (rawPriority === undefined && rawPinned === undefined) {
    return {
      errorResponse: NextResponse.json(
        { error: "At least one of priority or pinned must be provided." },
        { status: 400 }
      ),
    };
  }

  const updates: { priority?: TodoPriority; pinned?: boolean } = {};

  if (rawPriority !== undefined) {
    if (!isValidTodoPriority(rawPriority)) {
      return {
        errorResponse: NextResponse.json(
          { error: "Priority must be Low, Medium, or High." },
          { status: 400 }
        ),
      };
    }
    updates.priority = rawPriority;
  }

  if (rawPinned !== undefined) {
    if (typeof rawPinned !== "boolean") {
      return {
        errorResponse: NextResponse.json(
          { error: "Field 'pinned' must be a boolean." },
          { status: 400 }
        ),
      };
    }
    updates.pinned = rawPinned;
  }

  return updates;
}
