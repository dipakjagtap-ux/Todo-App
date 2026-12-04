"use client";

import { useState } from "react";
import { TodoInput } from "@/components/TodoInput";
import { TodoList } from "@/components/TodoList";
import type { Todo } from "@/types/todo";

interface TodoAppProps {
  initialTodos: Todo[];
}

async function readErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    if (data.error) {
      return data.error;
    }
  } catch {
    // Ignore JSON parse errors on error responses
  }
  return fallback;
}

export function TodoApp({ initialTodos }: TodoAppProps) {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [error, setError] = useState<string | null>(null);

  const handleAddTodo = async (text: string) => {
    setError(null);

    const response = await fetch("/api/todos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) {
      const message = await readErrorMessage(response, "Failed to save task.");
      setError(message);
      throw new Error(message);
    }

    const createdTodo = (await response.json()) as Todo;
    setTodos((prev) => [...prev, createdTodo]);
  };

  const handleUpdateTodo = async (id: string, text: string) => {
    setError(null);

    const response = await fetch(`/api/todos/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) {
      const message = await readErrorMessage(
        response,
        "Failed to update task."
      );
      setError(message);
      throw new Error(message);
    }

    const updatedTodo = (await response.json()) as Todo;
    setTodos((prev) =>
      prev.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo))
    );
  };

  const taskLabel = todos.length === 1 ? "task" : "tasks";

  return (
    <section className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-7">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            To-Do List
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Capture your tasks for today
          </p>
        </div>
        <span
          data-testid="todo-count"
          className="shrink-0 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/15 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20"
        >
          {todos.length} {taskLabel}
        </span>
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
        <TodoList todos={todos} onUpdateTodo={handleUpdateTodo} />
      </div>
    </section>
  );
}
