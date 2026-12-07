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

  const patchTodoField = async <K extends "priority" | "pinned">(
    id: string,
    field: K,
    value: Todo[K],
    fallbackError: string
  ) => {
    const previousValue = todos.find((todo) => todo.id === id)?.[field];
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, [field]: value } : todo))
    );

    try {
      const updatedTodo = await requestTodoMutation(
        `/api/todos/${id}`,
        "PATCH",
        { [field]: value },
        fallbackError
      );
      setTodos((prev) =>
        prev.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo))
      );
    } catch (err) {
      if (previousValue !== undefined) {
        setTodos((prev) =>
          prev.map((todo) =>
            todo.id === id ? { ...todo, [field]: previousValue } : todo
          )
        );
      }
      throw err;
    }
  };

  const handleUpdatePriority = (id: string, priority: TodoPriority) =>
    patchTodoField(
      id,
      "priority",
      priority,
      "Failed to update task priority."
    );

  const handleTogglePin = (id: string, pinned: boolean) =>
    patchTodoField(id, "pinned", pinned, "Failed to update task pin status.");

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
    <section className="flex min-h-screen w-full flex-1 flex-col bg-slate-50 dark:bg-slate-950">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            To-Do List
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Capture your tasks for today
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span
            data-testid="todo-count"
            className="rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/15 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20"
          >
            {todos.length} {taskLabel}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            data-testid="logout-button"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {isLoggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </header>

      <div className="flex-1 space-y-6 px-6 py-6 sm:px-10 sm:py-8">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <TodoInput onAddTodo={handleAddTodo} />
        </div>
        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {error}
          </p>
        ) : null}
        <TodoList
          todos={todos}
          onUpdatePriority={handleUpdatePriority}
          onTogglePin={handleTogglePin}
        />
      </div>
    </section>
  );
}
