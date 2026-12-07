import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { MAX_TASK_LENGTH } from "@/lib/constants";
import { createTodo, listTodos } from "@/lib/db";
import { parseCreateTodoBody } from "@/lib/todoValidation";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const todos = await listTodos();
    return NextResponse.json(todos, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch todos:", error);
    return NextResponse.json(
      { error: "Failed to load tasks from database." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = await parseCreateTodoBody(request, {
    maxLength: MAX_TASK_LENGTH,
  });
  if ("errorResponse" in parsed) {
    return parsed.errorResponse;
  }

  try {
    const todo = await createTodo(
      parsed.text,
      parsed.priority,
      parsed.dueDate,
      parsed.pinned
    );
    return NextResponse.json(todo, { status: 201 });
  } catch (error) {
    console.error("Failed to create todo:", error);
    return NextResponse.json(
      { error: "Failed to save task to database." },
      { status: 500 }
    );
  }
}
