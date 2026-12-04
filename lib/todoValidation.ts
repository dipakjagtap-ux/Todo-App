import { NextResponse } from "next/server";
import { EDIT_TASK_LENGTH_ERROR } from "@/lib/constants";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

interface ParseTodoTextOptions {
  maxLength?: number;
}

export async function parseTodoTextBody(
  request: Request,
  options?: ParseTodoTextOptions
): Promise<{ text: string } | { errorResponse: NextResponse }> {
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

  const rawText =
    typeof body === "object" && body !== null && "text" in body
      ? (body as { text: unknown }).text
      : undefined;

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
        { error: EDIT_TASK_LENGTH_ERROR },
        { status: 400 }
      ),
    };
  }

  return { text: trimmed };
}
