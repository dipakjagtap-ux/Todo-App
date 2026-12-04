"use client";

import { useSyncExternalStore } from "react";
import { TodoInput } from "@/components/TodoInput";
import { TodoList } from "@/components/TodoList";
import type { Todo } from "@/types/todo";

const STORAGE_KEY = "todos";
const STORAGE_EVENT = "todo-storage-change";
const EMPTY_TODOS: Todo[] = [];

let cachedRaw: string | null = null;
let cachedTodos: Todo[] = EMPTY_TODOS;
let isUsingMemoryFallback = false;

function parseTodos(raw: string | null): Todo[] {
  if (!raw) {
    return EMPTY_TODOS;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return EMPTY_TODOS;
    }

    return parsed.filter(
      (item): item is Todo =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as Todo).id === "string" &&
        typeof (item as Todo).text === "string" &&
        typeof (item as Todo).createdAt === "number"
    );
  } catch {
    return EMPTY_TODOS;
  }
}

function getSnapshot(): Todo[] {
  if (typeof window === "undefined") {
    return EMPTY_TODOS;
  }
  if (isUsingMemoryFallback) {
    return cachedTodos;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedTodos = parseTodos(raw);
    }
    return cachedTodos;
  } catch {
    return cachedTodos;
  }
}

function getServerSnapshot(): Todo[] {
  return EMPTY_TODOS;
}

function subscribe(onStoreChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORAGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORAGE_EVENT, onStoreChange);
  };
}

function saveTodos(nextTodos: Todo[]): void {
  const serialized = JSON.stringify(nextTodos);
  cachedRaw = serialized;
  cachedTodos = nextTodos;

  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    isUsingMemoryFallback = true;
  }

  window.dispatchEvent(new Event(STORAGE_EVENT));
}

function createTodoId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function HomePage() {
  const todos = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const handleAddTodo = (text: string) => {
    const newTodo: Todo = {
      id: createTodoId(),
      text,
      createdAt: Date.now(),
    };

    saveTodos([...todos, newTodo]);
  };

  const taskLabel = todos.length === 1 ? "task" : "tasks";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6">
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
          <TodoList todos={todos} />
        </div>
      </section>
    </main>
  );
}
