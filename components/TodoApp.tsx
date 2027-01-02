"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TodoInput } from "@/components/TodoInput";
import {
  filterAndSortTodos,
  TodoList,
  type PriorityFilter,
} from "@/components/TodoList";
import { UndoToast } from "@/components/UndoToast";
import { TODO_PRIORITIES, UNDO_TOAST_DURATION_MS } from "@/lib/constants";
import { readErrorMessage } from "@/lib/http";
import type { Todo, TodoPriority } from "@/types/todo";

const PRIORITY_FILTERS: readonly PriorityFilter[] = [
  "All",
  ...TODO_PRIORITIES,
];

interface TodoAppProps {
  initialTodos: Todo[];
}

export function TodoApp({ initialTodos }: TodoAppProps) {
  const router = useRouter();
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("All");
  const [error, setError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Todo | null>(null);
  const [undoingTodoId, setUndoingTodoId] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const pendingDeleteRef = useRef<Todo | null>(null);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const taskMutationsRef = useRef<Map<string, Promise<unknown>>>(new Map());

  const clearDeleteTimer = () => {
    if (deleteTimerRef.current !== null) {
      clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = null;
    }
  };

  const enqueueTaskMutation = <T,>(
    id: string,
    operation: () => Promise<T>
  ): Promise<T> => {
    const previous = taskMutationsRef.current.get(id) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(operation);
    taskMutationsRef.current.set(id, next);
    next.finally(() => {
      if (taskMutationsRef.current.get(id) === next) {
        taskMutationsRef.current.delete(id);
      }
    });
    return next;
  };

  const requestTodoMutation = async <T,>(
    url: string,
    method: "POST" | "PATCH" | "DELETE",
    body: Record<string, unknown> | undefined,
    fallbackError: string,
    options?: { keepalive?: boolean }
  ): Promise<T> => {
    setError(null);

    const response = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      keepalive: options?.keepalive,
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

    return (await response.json()) as T;
  };

  const permanentlyDeleteTodo = (id: string) =>
    enqueueTaskMutation(id, () =>
      requestTodoMutation<{ ok: boolean }>(
        `/api/todos/${id}`,
        "DELETE",
        undefined,
        "Failed to permanently delete task.",
        { keepalive: true }
      )
    ).catch(() => {
      // Error state is already handled by requestTodoMutation
    });

  useEffect(() => {
    const handlePageHide = () => {
      const pending = pendingDeleteRef.current;
      if (!pending) {
        return;
      }

      clearDeleteTimer();
      pendingDeleteRef.current = null;
      void fetch(`/api/todos/${pending.id}`, {
        method: "DELETE",
        keepalive: true,
      });
    };

    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      clearDeleteTimer();
    };
  }, []);

  const handleAddTodo = async (text: string) => {
    const createdTodo = await requestTodoMutation<Todo>(
      "/api/todos",
      "POST",
      { text },
      "Failed to save task."
    );
    setTodos((prev) => [...prev, createdTodo]);
  };

  const handleToggleCompleted = async (id: string, completed: boolean) => {
    const previousCompleted = todos.find((todo) => todo.id === id)?.completed;
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, completed } : todo))
    );

    try {
      const updatedTodo = await requestTodoMutation<Todo>(
        `/api/todos/${id}`,
        "PATCH",
        { completed },
        "Failed to update task status."
      );
      setTodos((prev) =>
        prev.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo))
      );
    } catch (err) {
      if (previousCompleted !== undefined) {
        setTodos((prev) =>
          prev.map((todo) =>
            todo.id === id ? { ...todo, completed: previousCompleted } : todo
          )
        );
      }
      throw err;
    }
  };

  const handleUpdateTodoText = async (id: string, text: string) => {
    const updatedTodo = await requestTodoMutation<Todo>(
      `/api/todos/${id}`,
      "PATCH",
      { text },
      "Failed to update task."
    );
    setTodos((prev) =>
      prev.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo))
    );
  };

  const handleUpdatePriority = async (id: string, priority: TodoPriority) => {
    const previousPriority = todos.find((todo) => todo.id === id)?.priority;
    if (previousPriority === priority) {
      return;
    }

    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, priority } : todo))
    );

    try {
      const updatedTodo = await requestTodoMutation<Todo>(
        `/api/todos/${id}`,
        "PATCH",
        { priority },
        "Failed to update task priority."
      );
      setTodos((prev) =>
        prev.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo))
      );
    } catch (err) {
      if (previousPriority !== undefined) {
        setTodos((prev) =>
          prev.map((todo) =>
            todo.id === id ? { ...todo, priority: previousPriority } : todo
          )
        );
      }
      throw err;
    }
  };

  const handleDeleteTodo = (id: string) => {
    const targetTodo = todos.find((todo) => todo.id === id);
    if (!targetTodo) {
      return;
    }

    clearDeleteTimer();
    const supersededTodo = pendingDeleteRef.current;
    if (supersededTodo && supersededTodo.id !== targetTodo.id) {
      void permanentlyDeleteTodo(supersededTodo.id);
    }

    setTodos((prev) => prev.filter((todo) => todo.id !== id));
    pendingDeleteRef.current = targetTodo;
    setPendingDelete(targetTodo);

    deleteTimerRef.current = setTimeout(() => {
      deleteTimerRef.current = null;
      const expiredTodo = pendingDeleteRef.current;
      pendingDeleteRef.current = null;
      setPendingDelete(null);
      if (expiredTodo) {
        void permanentlyDeleteTodo(expiredTodo.id);
      }
    }, UNDO_TOAST_DURATION_MS);

    void enqueueTaskMutation(id, () =>
      requestTodoMutation<Todo>(
        `/api/todos/${id}`,
        "PATCH",
        { deleted: true },
        "Failed to delete task.",
        { keepalive: true }
      )
    ).catch(() => {
      if (pendingDeleteRef.current?.id === id) {
        clearDeleteTimer();
        pendingDeleteRef.current = null;
        setPendingDelete(null);
      }
      setTodos((prev) =>
        prev.some((todo) => todo.id === targetTodo.id)
          ? prev
          : [...prev, targetTodo]
      );
    });
  };

  const handleUndoDelete = async () => {
    const todoToRestore = pendingDeleteRef.current;
    if (!todoToRestore || undoingTodoId === todoToRestore.id) {
      return;
    }

    clearDeleteTimer();
    pendingDeleteRef.current = null;
    setUndoingTodoId(todoToRestore.id);

    try {
      const restoredTodo = await enqueueTaskMutation(todoToRestore.id, () =>
        requestTodoMutation<Todo>(
          `/api/todos/${todoToRestore.id}`,
          "PATCH",
          { deleted: false },
          "Failed to restore task.",
          { keepalive: true }
        )
      );
      setTodos((prev) =>
        prev.some((todo) => todo.id === restoredTodo.id)
          ? prev
          : [...prev, restoredTodo]
      );
    } catch {
      // Error banner is set by requestTodoMutation
    } finally {
      setPendingDelete((current) =>
        current?.id === todoToRestore.id ? null : current
      );
      setUndoingTodoId((current) =>
        current === todoToRestore.id ? null : current
      );
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    try {
      const pending = pendingDeleteRef.current;
      if (pending) {
        clearDeleteTimer();
        pendingDeleteRef.current = null;
        setPendingDelete(null);
        await permanentlyDeleteTodo(pending.id);
      }

      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const filteredTodos = filterAndSortTodos(
    todos,
    searchQuery,
    priorityFilter
  );
  const hasActiveFilter =
    searchQuery.trim().length > 0 || priorityFilter !== "All";
  const taskLabel = todos.length === 1 ? "task" : "tasks";

  return (
    <section className="flex min-h-screen w-full flex-1 flex-col bg-slate-50 dark:bg-slate-950">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            To-Do List
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Track, search, and complete your tasks
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {hasActiveFilter ? (
            <span
              data-testid="todo-count"
              className="rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/15 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20"
            >
              Showing {filteredTodos.length} of {todos.length} {taskLabel}
            </span>
          ) : null}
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

      <div className="flex-1 space-y-6 px-6 py-6 pb-24 sm:px-10 sm:py-8 sm:pb-24">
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

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="todo-search-input" className="sr-only">
              Search tasks
            </label>
            <input
              ref={searchInputRef}
              id="todo-search-input"
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && searchQuery) {
                  setSearchQuery("");
                }
              }}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              data-testid="todo-search-input"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3.5 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-800"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                data-testid="clear-search-button"
                className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-sm leading-none text-slate-400 transition hover:bg-slate-200/80 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                ×
              </button>
            ) : null}
          </div>

          <div
            role="group"
            aria-label="Filter by priority"
            className="flex flex-wrap items-center gap-1.5"
          >
            {PRIORITY_FILTERS.map((option) => {
              const isActive = priorityFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setPriorityFilter(option)}
                  aria-pressed={isActive}
                  data-testid={`priority-filter-${option.toLowerCase()}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-sm dark:bg-indigo-500"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        <TodoList
          todos={todos}
          searchQuery={searchQuery}
          priorityFilter={priorityFilter}
          onToggleCompleted={handleToggleCompleted}
          onUpdateTodoText={handleUpdateTodoText}
          onUpdatePriority={handleUpdatePriority}
          onDeleteTodo={handleDeleteTodo}
        />
      </div>

      {pendingDelete ? (
        <UndoToast
          todoId={pendingDelete.id}
          isUndoing={undoingTodoId === pendingDelete.id}
          onUndo={handleUndoDelete}
        />
      ) : null}
    </section>
  );
}
