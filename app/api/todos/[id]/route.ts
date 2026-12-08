import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteTodo, updateTodoPriority } from "@/lib/db";
import { isValidUuid, parsePriorityBody } from "@/lib/todoValidation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function validateAuthorizedTodoRequest(
  context: RouteContext
): Promise<{ id: string } | { errorResponse: NextResponse }> {
  if (!(await isAuthenticated())) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Invalid task ID." },
        { status: 400 }
      ),
    };
  }

  return { id };
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await validateAuthorizedTodoRequest(context);
  if ("errorResponse" in auth) {
    return auth.errorResponse;
  }

  const parsed = await parsePriorityBody(request);
  if ("errorResponse" in parsed) {
    return parsed.errorResponse;
  }

  try {
    const updated = await updateTodoPriority(auth.id, parsed.priority);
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

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await validateAuthorizedTodoRequest(context);
  if ("errorResponse" in auth) {
    return auth.errorResponse;
  }

  try {
    const deleted = await deleteTodo(auth.id);
    if (!deleted) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Failed to delete todo:", error);
    return NextResponse.json(
      { error: "Failed to delete task from database." },
      { status: 500 }
    );
  }
}
