import { NextResponse } from "next/server";
import { MAX_EDIT_TASK_LENGTH } from "@/lib/constants";
import { updateTodo } from "@/lib/db";
import { isValidUuid, parseTodoTextBody } from "@/lib/todoValidation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;

  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid task ID." }, { status: 400 });
  }

  const parsed = await parseTodoTextBody(request, {
    maxLength: MAX_EDIT_TASK_LENGTH,
  });
  if ("errorResponse" in parsed) {
    return parsed.errorResponse;
  }

  try {
    const updated = await updateTodo(id, parsed.text);
    if (!updated) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    console.error("Failed to update todo:", error);
    return NextResponse.json(
      { error: "Failed to update task in database." },
      { status: 500 }
    );
  }
}
