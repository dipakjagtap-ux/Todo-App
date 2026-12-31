"use client";

import { useState } from "react";
import type { Todo, TodoPriority } from "@/types/todo";

export type PriorityFilter = "All" | TodoPriority;

export function filterAndSortTodos(
  todos: Todo[],
  searchQuery = "",
  priorityFilter: PriorityFilter = "All"
): Todo[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return [...todos]
    .sort((a, b) => a.createdAt - b.createdAt)
    .filter((todo) => {
      const matchesPriority =
        priorityFilter === "All" || todo.priority === priorityFilter;
      const matchesSearch = normalizedQuery
        ? todo.text.toLowerCase().includes(normalizedQuery)
        : true;
      return matchesPriority && matchesSearch;
    });
}

interface TodoListProps {
  todos: Todo[];
  searchQuery?: string;
  priorityFilter?: PriorityFilter;
  isClearingCompleted?: boolean;
  onToggleCompleted: (id: string, completed: boolean) => Promise<void>;
  onDeleteTodo: (id: string) => Promise<void>;
  onClearCompleted: () => Promise<void> | void;
  onResetFilters: () => void;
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

interface TodoItemRowProps {
  todo: Todo;
  onToggleCompleted: (id: string, completed: boolean) => Promise<void>;
  onDeleteTodo: (id: string) => Promise<void>;
}

function TodoItemRow({
  todo,
  onToggleCompleted,
  onDeleteTodo,
}: TodoItemRowProps) {
  const [isToggling, setIsToggling] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const styles = PRIORITY_STYLES[todo.priority];

  const handleToggleCompleted = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const nextCompleted = event.target.checked;
    if (isToggling || isDeleting) {
      return;
    }

    setIsToggling(true);
    try {
      await onToggleCompleted(todo.id, nextCompleted);
    } catch {
      // Error banner and state rollback are handled by TodoApp
    } finally {
      setIsToggling(false);
    }
  };

  const handleDelete = async () => {
    if (isDeleting || isToggling) {
      return;
    }

    setIsDeleting(true);
    try {
      await onDeleteTodo(todo.id);
    } catch {
      setIsDeleting(false);
    }
  };

  return (
    <li
      data-testid="todo-item"
      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm transition-colors ${styles.row}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={handleToggleCompleted}
          disabled={isToggling || isDeleting}
          aria-label={`Mark "${todo.text}" as ${
            todo.completed ? "incomplete" : "completed"
          }`}
          data-testid={`todo-checkbox-${todo.id}`}
          className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800"
        />
        <span
          aria-hidden="true"
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${styles.dot}`}
        />
        <span
          className={`min-w-0 flex-1 break-words leading-relaxed ${
            todo.completed
              ? "line-through text-slate-400 dark:text-slate-500"
              : todo.priority === "High"
                ? "font-medium"
                : ""
          }`}
        >
          {todo.text}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span
          data-priority={todo.priority}
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles.badge}`}
        >
          {todo.priority}
        </span>
        <button
          type="button"
          onClick={() => void handleDelete()}
          disabled={isToggling || isDeleting}
          aria-label={`Delete "${todo.text}"`}
          data-testid={`delete-todo-${todo.id}`}
          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/50"
        >
          {isDeleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </li>
  );
}

export function TodoList({
  todos,
  searchQuery = "",
  priorityFilter = "All",
  isClearingCompleted = false,
  onToggleCompleted,
  onDeleteTodo,
  onClearCompleted,
  onResetFilters,
}: TodoListProps) {
  const sortedTodos = filterAndSortTodos(todos, searchQuery, priorityFilter);
  const completedCount = todos.filter((todo) => todo.completed).length;
  const taskLabel = todos.length === 1 ? "task" : "tasks";
  const trimmedSearch = searchQuery.trim();

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div
        data-testid="todo-summary-bar"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <span
          data-testid="todo-summary-count"
          className="font-medium text-slate-600 dark:text-slate-300"
        >
          {todos.length} {taskLabel} · {completedCount} completed
        </span>
        <button
          type="button"
          onClick={onClearCompleted}
          disabled={completedCount === 0 || isClearingCompleted}
          data-testid="clear-completed-button"
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
        >
          {isClearingCompleted ? "Clearing..." : "Clear completed"}
        </button>
      </div>

      <ul
        data-testid="todo-list"
        aria-label="Task list"
        className="divide-y divide-slate-100 bg-slate-50/50 dark:divide-slate-800 dark:bg-slate-800/30"
      >
        {todos.length === 0 ? (
          <li
            data-testid="todo-empty-state"
            className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
          >
            No tasks yet. Add one above to get started.
          </li>
        ) : sortedTodos.length === 0 ? (
          <li
            data-testid="todo-empty-search"
            className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
          >
            <span>
              {trimmedSearch
                ? `No tasks match "${trimmedSearch}".`
                : "No matching tasks found."}
            </span>
            <button
              type="button"
              onClick={onResetFilters}
              data-testid="reset-filters-button"
              className="text-xs font-medium text-indigo-600 underline-offset-2 transition hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:text-indigo-400"
            >
              Reset filters
            </button>
          </li>
        ) : (
          sortedTodos.map((todo) => (
            <TodoItemRow
              key={todo.id}
              todo={todo}
              onToggleCompleted={onToggleCompleted}
              onDeleteTodo={onDeleteTodo}
            />
          ))
        )}
      </ul>
    </div>
  );
}
