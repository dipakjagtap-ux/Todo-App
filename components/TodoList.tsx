"use client";

import { FormEvent, KeyboardEvent, useState } from "react";
import type { Todo } from "@/types/todo";

interface TodoListProps {
  todos: Todo[];
  onUpdateTodo: (id: string, text: string) => Promise<void>;
}

interface TodoItemRowProps {
  todo: Todo;
  onUpdateTodo: (id: string, text: string) => Promise<void>;
}

function TodoItemRow({ todo, onUpdateTodo }: TodoItemRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(todo.text);
  const [isSaving, setIsSaving] = useState(false);

  const startEditing = () => {
    setDraft(todo.text);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    if (isSaving) {
      return;
    }
    setDraft(todo.text);
    setIsEditing(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      cancelEditing();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSaving) {
      return;
    }

    if (trimmed === todo.text) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      await onUpdateTodo(todo.id, trimmed);
      setIsEditing(false);
    } catch {
      // Keep edit mode open so user can retry or cancel
    } finally {
      setIsSaving(false);
    }
  };

  if (isEditing) {
    return (
      <li
        data-testid="todo-item"
        className="px-4 py-3 text-sm text-slate-800 dark:text-slate-200"
      >
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSaving}
            autoFocus
            aria-label="Edit task"
            data-testid="edit-todo-input"
            className="min-w-0 flex-1 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-sm text-slate-900 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60 dark:border-indigo-500/50 dark:bg-slate-800 dark:text-slate-100"
          />
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="submit"
              disabled={isSaving}
              data-testid="save-todo-button"
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              onClick={cancelEditing}
              disabled={isSaving}
              data-testid="cancel-edit-button"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      data-testid="todo-item"
      className="flex items-start justify-between gap-3 px-4 py-3 text-sm text-slate-800 transition-colors hover:bg-white dark:text-slate-200 dark:hover:bg-slate-800/60"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400"
        />
        <span className="min-w-0 flex-1 break-words leading-relaxed">
          {todo.text}
        </span>
      </div>
      <button
        type="button"
        onClick={startEditing}
        data-testid="edit-todo-button"
        aria-label={`Edit "${todo.text}"`}
        className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 dark:text-slate-400 dark:hover:bg-slate-700/70 dark:hover:text-indigo-300"
      >
        Edit
      </button>
    </li>
  );
}

export function TodoList({ todos, onUpdateTodo }: TodoListProps) {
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
          <TodoItemRow key={todo.id} todo={todo} onUpdateTodo={onUpdateTodo} />
        ))
      )}
    </ul>
  );
}
