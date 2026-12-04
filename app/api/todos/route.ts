import { NextResponse } from "next/server";
import { createTodo, listTodos } from "@/lib/db";

export async function GET() {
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
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const rawText =
    typeof body === "object" && body !== null && "text" in body
      ? (body as { text: unknown }).text
      : undefined;

  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return NextResponse.json(
      { error: "Task text must be a non-empty string." },
      { status: 400 }
    );
  }

  try {
    const todo = await createTodo(rawText);
    return NextResponse.json(todo, { status: 201 });
  } catch (error) {
    console.error("Failed to create todo:", error);
    return NextResponse.json(
      { error: "Failed to save task to database." },
      { status: 500 }
    );
  }
}
