import { NextResponse } from "next/server";
import {
  DEFAULT_TODO_CATEGORY,
  TASK_LENGTH_ERROR,
  TODO_CATEGORIES,
} from "@/lib/constants";
import type { TodoCategory } from "@/types/todo";

const DUE_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidTodoCategory(value: unknown): value is TodoCategory {
  return (
    typeof value === "string" &&
    (TODO_CATEGORIES as readonly string[]).includes(value)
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
  | { text: string; category: TodoCategory; dueDate: string | null }
  | { errorResponse: NextResponse }
> {
  const parsed = await parseJsonObject(request);
  if ("errorResponse" in parsed) {
    return parsed;
  }

  const {
    text: rawText,
    category: rawCategory,
    dueDate: rawDueDate,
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

  if (rawCategory !== undefined && !isValidTodoCategory(rawCategory)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Category must be Work, Personal, or Shopping." },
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

  return {
    text: trimmed,
    category:
      rawCategory !== undefined ? rawCategory : DEFAULT_TODO_CATEGORY,
    dueDate,
  };
}
