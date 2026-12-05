"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TodoInput } from "@/components/TodoInput";
import { TodoList } from "@/components/TodoList";
import { readErrorMessage } from "@/lib/http";
import type { Todo, TodoPriority } from "@/types/todo";

interface TodoAppProps {
  initialTodos: Todo[];
}

export function TodoApp({ initialTodos }: TodoAppProps) {
  const router = useRouter();
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [error, setError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const requestTodoMutation = async (
    url: string,
    method: "POST" | "PATCH",
    body: Record<string, unknown>,
    fallbackError: string
  ): Promise<Todo> => {
    setError(null);

    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (response.status === 401) {
      router.push("/login");
      router.refresh();
      throw new Error("Session expired. Please sign in again.");
    }

    if (!response.ok) {
      const message = await readErrorMessage(response, fallbackError);
      setError(message);
      throw new Error(message);
    }

    return (await response.json()) as Todo;
  };

  const handleAddTodo = async (text: string, dueDate: string | null) => {
    const createdTodo = await requestTodoMutation(
      "/api/todos",
      "POST",
      { text, dueDate },
      "Failed to save task."
    );
    setTodos((prev) => [...prev, createdTodo]);
  };

  const handleUpdatePriority = async (id: string, priority: TodoPriority) => {
    const previousPriority = todos.find((todo) => todo.id === id)?.priority;
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, priority } : todo))
    );

    try {
      const updatedTodo = await requestTodoMutation(
        `/api/todos/${id}`,
        "PATCH",
        { priority },
        "Failed to update task priority."
      );
      setTodos((prev) =>
        prev.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo))
      );
    } catch (err) {
      if (previousPriority) {
        setTodos((prev) =>
          prev.map((todo) =>
            todo.id === id ? { ...todo, priority: previousPriority } : todo
          )
        );
      }
      throw err;
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const taskLabel = todos.length === 1 ? "task" : "tasks";

  return (
    <section className="w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-7">
      <header className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            To-Do List
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Capture your tasks for today
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            data-testid="todo-count"
            className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/15 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20"
          >
            {todos.length} {taskLabel}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            data-testid="logout-button"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {isLoggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </header>

      <div className="space-y-5">
        <TodoInput onAddTodo={handleAddTodo} />
        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {error}
          </p>
        ) : null}
        <TodoList todos={todos} onUpdatePriority={handleUpdatePriority} />
      </div>
    </section>
  );
}
