"use client";

import { useState } from "react";
import type { Todo } from "@/types/todo";

interface TodoListProps {
  todos: Todo[];
  onToggleImportant: (id: string, important: boolean) => Promise<void>;
}

interface StarIconProps {
  filled: boolean;
}

function StarIcon({ filled }: StarIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
      />
    </svg>
  );
}

interface TodoItemRowProps {
  todo: Todo;
  onToggleImportant: (id: string, important: boolean) => Promise<void>;
}

function TodoItemRow({ todo, onToggleImportant }: TodoItemRowProps) {
  const [isToggling, setIsToggling] = useState(false);

  const handleToggle = async () => {
    if (isToggling) {
      return;
    }

    setIsToggling(true);
    try {
      await onToggleImportant(todo.id, !todo.important);
    } catch {
      // Error banner is handled by TodoApp
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <li
      data-testid="todo-item"
      data-important={todo.important ? "true" : "false"}
      className={`flex items-start justify-between gap-3 px-4 py-3 text-sm transition-colors ${
        todo.important
          ? "bg-amber-50/80 text-slate-900 hover:bg-amber-50 dark:bg-amber-500/10 dark:text-amber-50 dark:hover:bg-amber-500/15"
          : "text-slate-800 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-800/60"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
            todo.important
              ? "bg-amber-500 dark:bg-amber-400"
              : "bg-indigo-500 dark:bg-indigo-400"
          }`}
        />
        <span
          className={`min-w-0 flex-1 break-words leading-relaxed ${
            todo.important ? "font-medium" : ""
          }`}
        >
          {todo.text}
        </span>
      </div>
      <button
        type="button"
        onClick={handleToggle}
        disabled={isToggling}
        aria-pressed={todo.important}
        aria-label={
          todo.important
            ? `Unmark "${todo.text}" as important`
            : `Mark "${todo.text}" as important`
        }
        data-testid="toggle-important-btn"
        className={`shrink-0 rounded-lg p-1.5 transition focus:outline-none focus:ring-2 focus:ring-amber-400/50 disabled:cursor-not-allowed disabled:opacity-60 ${
          todo.important
            ? "text-amber-500 hover:bg-amber-100/80 dark:text-amber-400 dark:hover:bg-amber-500/20"
            : "text-slate-400 hover:bg-slate-100 hover:text-amber-500 dark:text-slate-500 dark:hover:bg-slate-700/70 dark:hover:text-amber-400"
        }`}
      >
        <StarIcon filled={todo.important} />
      </button>
    </li>
  );
}

export function TodoList({ todos, onToggleImportant }: TodoListProps) {
  return (
    <ul
      data-testid="todo-list"
      aria-label="Task list"
      className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/30"
    >
      {todos.length === 0 ? (
        <li className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No tasks yet. Add one above to get started.
        </li>
      ) : (
        todos.map((todo) => (
          <TodoItemRow
            key={todo.id}
            todo={todo}
            onToggleImportant={onToggleImportant}
          />
        ))
      )}
    </ul>
  );
}
