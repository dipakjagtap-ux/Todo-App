import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { updateTodoPriority } from "@/lib/db";
import { isValidUuid, parsePriorityBody } from "@/lib/todoValidation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid task ID." }, { status: 400 });
  }

  const parsed = await parsePriorityBody(request);
  if ("errorResponse" in parsed) {
    return parsed.errorResponse;
  }

  try {
    const updated = await updateTodoPriority(id, parsed.priority);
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
