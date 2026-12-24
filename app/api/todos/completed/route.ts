import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { clearCompletedTodos } from "@/lib/db";

export async function DELETE() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const deletedCount = await clearCompletedTodos();
    return NextResponse.json({ ok: true, deletedCount }, { status: 200 });
  } catch (error) {
    console.error("Failed to clear completed todos:", error);
    return NextResponse.json(
      { error: "Failed to clear completed tasks from database." },
      { status: 500 }
    );
  }
}
