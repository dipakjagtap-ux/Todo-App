"use client";

import { useState } from "react";
import { TODO_PRIORITIES } from "@/lib/constants";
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
  onUpdatePriority: (id: string, priority: TodoPriority) => Promise<void>;
  onDeleteTodo: (id: string) => Promise<void>;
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
  onUpdatePriority: (id: string, priority: TodoPriority) => Promise<void>;
  onDeleteTodo: (id: string) => Promise<void>;
}

function TodoItemRow({
  todo,
  onUpdatePriority,
  onDeleteTodo,
}: TodoItemRowProps) {
  const [isUpdatingPriority, setIsUpdatingPriority] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const styles = PRIORITY_STYLES[todo.priority];

  const handlePriorityChange = async (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const nextPriority = event.target.value as TodoPriority;
    if (isUpdatingPriority || isDeleting || nextPriority === todo.priority) {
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

  const handleDelete = async () => {
    if (isDeleting) {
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
        <span
          aria-hidden="true"
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${styles.dot}`}
        />
        <span
          className={`min-w-0 flex-1 break-words leading-relaxed ${
            todo.priority === "High" ? "font-medium" : ""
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
        <select
          value={todo.priority}
          onChange={handlePriorityChange}
          disabled={isUpdatingPriority || isDeleting}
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
        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          aria-label={`Delete "${todo.text}"`}
          data-testid="delete-todo-button"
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
  onUpdatePriority,
  onDeleteTodo,
}: TodoListProps) {
  const sortedTodos = filterAndSortTodos(todos, searchQuery, priorityFilter);

  return (
    <ul
      data-testid="todo-list"
      aria-label="Task list"
      className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/30"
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
          className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
        >
          No matching tasks found.
        </li>
      ) : (
        sortedTodos.map((todo) => (
          <TodoItemRow
            key={todo.id}
            todo={todo}
            onUpdatePriority={onUpdatePriority}
            onDeleteTodo={onDeleteTodo}
          />
        ))
      )}
    </ul>
  );
}
