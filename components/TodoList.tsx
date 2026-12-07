"use client";

import { useState } from "react";
import { TODO_PRIORITIES } from "@/lib/constants";
import type { Todo, TodoPriority } from "@/types/todo";

interface TodoListProps {
  todos: Todo[];
  onUpdatePriority: (id: string, priority: TodoPriority) => Promise<void>;
  onTogglePin: (id: string, pinned: boolean) => Promise<void>;
}

const PRIORITY_STYLES: Record<
  TodoPriority,
  { badge: string; dot: string; row: string }
> = {
  Low: {
    badge:
      "bg-slate-100 text-slate-700 ring-slate-300/60 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
    dot: "bg-slate-400 dark:bg-slate-500",
    row: "text-slate-800 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-800/60",
  },
  Medium: {
    badge:
      "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20",
    dot: "bg-indigo-500 dark:bg-indigo-400",
    row: "text-slate-800 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-800/60",
  },
  High: {
    badge:
      "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/20",
    dot: "bg-rose-500 dark:bg-rose-400",
    row: "bg-rose-50/40 text-slate-900 hover:bg-rose-50/70 dark:bg-rose-500/5 dark:text-rose-50 dark:hover:bg-rose-500/10",
  },
};

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
      />
    </svg>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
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
  onUpdatePriority: (id: string, priority: TodoPriority) => Promise<void>;
  onTogglePin: (id: string, pinned: boolean) => Promise<void>;
}

function TodoItemRow({
  todo,
  onUpdatePriority,
  onTogglePin,
}: TodoItemRowProps) {
  const [isUpdatingPriority, setIsUpdatingPriority] = useState(false);
  const [isTogglingPin, setIsTogglingPin] = useState(false);
  const styles = PRIORITY_STYLES[todo.priority];

  const handlePriorityChange = async (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const nextPriority = event.target.value as TodoPriority;
    if (isUpdatingPriority || nextPriority === todo.priority) {
      return;
    }

    setIsUpdatingPriority(true);
    try {
      await onUpdatePriority(todo.id, nextPriority);
    } catch {
      // Error banner and state rollback are handled by TodoApp
    } finally {
      setIsUpdatingPriority(false);
    }
  };

  const handlePinToggle = async () => {
    if (isTogglingPin) {
      return;
    }

    setIsTogglingPin(true);
    try {
      await onTogglePin(todo.id, !todo.pinned);
    } catch {
      // Error banner and state rollback are handled by TodoApp
    } finally {
      setIsTogglingPin(false);
    }
  };

  const rowHighlightClass = todo.pinned
    ? "bg-amber-50/70 text-slate-900 hover:bg-amber-50 dark:bg-amber-500/10 dark:text-amber-50 dark:hover:bg-amber-500/15"
    : styles.row;

  return (
    <li
      data-testid="todo-item"
      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm transition-colors ${rowHighlightClass}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
            todo.pinned ? "bg-amber-500 dark:bg-amber-400" : styles.dot
          }`}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`break-words leading-relaxed ${
                todo.priority === "High" || todo.pinned ? "font-medium" : ""
              }`}
            >
              {todo.text}
            </span>
            {todo.pinned ? (
              <span
                data-testid="todo-pinned-badge"
                className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-400/30"
              >
                Pinned
              </span>
            ) : null}
          </div>
          {todo.dueDate ? (
            <span
              data-testid="todo-due-date"
              className="mt-1 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
            >
              <CalendarIcon />
              {todo.dueDate}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={handlePinToggle}
          disabled={isTogglingPin}
          aria-pressed={todo.pinned}
          aria-label={
            todo.pinned ? `Unpin "${todo.text}"` : `Pin "${todo.text}"`
          }
          data-testid="todo-pin-btn"
          className={`rounded-lg p-1.5 transition focus:outline-none focus:ring-2 focus:ring-amber-400/50 disabled:cursor-not-allowed disabled:opacity-60 ${
            todo.pinned
              ? "text-amber-500 hover:bg-amber-100/80 dark:text-amber-400 dark:hover:bg-amber-500/20"
              : "text-slate-400 hover:bg-slate-100 hover:text-amber-500 dark:text-slate-500 dark:hover:bg-slate-700/70 dark:hover:text-amber-400"
          }`}
        >
          <StarIcon filled={todo.pinned} />
        </button>
        <span
          data-priority={todo.priority}
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles.badge}`}
        >
          {todo.priority}
        </span>
        <select
          value={todo.priority}
          onChange={handlePriorityChange}
          disabled={isUpdatingPriority}
          aria-label={`Priority for "${todo.text}"`}
          data-testid="priority-select"
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {TODO_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </select>
      </div>
    </li>
  );
}

export function TodoList({
  todos,
  onUpdatePriority,
  onTogglePin,
}: TodoListProps) {
  const sortedTodos = [...todos].sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    return a.createdAt - b.createdAt;
  });

  return (
    <ul
      data-testid="todo-list"
      aria-label="Task list"
      className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/30"
    >
      {sortedTodos.length === 0 ? (
        <li className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No tasks yet. Add one above to get started.
        </li>
      ) : (
        sortedTodos.map((todo) => (
          <TodoItemRow
            key={todo.id}
            todo={todo}
            onUpdatePriority={onUpdatePriority}
            onTogglePin={onTogglePin}
          />
        ))
      )}
    </ul>
  );
}
