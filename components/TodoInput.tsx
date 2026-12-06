"use client";

import { FormEvent, useState } from "react";
import {
  DEFAULT_TODO_CATEGORY,
  MAX_TASK_LENGTH,
  TASK_LENGTH_ERROR,
  TODO_CATEGORIES,
} from "@/lib/constants";
import type { TodoCategory } from "@/types/todo";

interface TodoInputProps {
  onAddTodo: (
    text: string,
    category: TodoCategory,
    dueDate: string | null
  ) => Promise<void> | void;
}

export function TodoInput({ onAddTodo }: TodoInputProps) {
  const [value, setValue] = useState("");
  const [category, setCategory] = useState<TodoCategory>(DEFAULT_TODO_CATEGORY);
  const [dueDate, setDueDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmed = value.trim();
  const validationError =
    trimmed.length > MAX_TASK_LENGTH ? TASK_LENGTH_ERROR : null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmed || trimmed.length > MAX_TASK_LENGTH || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onAddTodo(trimmed, category, dueDate ? dueDate : null);
      setValue("");
      setCategory(DEFAULT_TODO_CATEGORY);
      setDueDate("");
    } catch {
      // Keep the input fields intact if saving fails
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <label htmlFor="todo-input" className="sr-only">
          New task
        </label>
        <input
          id="todo-input"
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Add a new task..."
          disabled={isSubmitting}
          aria-invalid={Boolean(validationError)}
          aria-describedby={validationError ? "todo-error" : undefined}
          data-testid="todo-input"
          className={`min-w-0 flex-1 rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 disabled:opacity-60 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800 ${
            validationError
              ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/30 dark:border-rose-500/70"
              : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/30 dark:border-slate-700 dark:focus:border-indigo-400"
          }`}
        />
        <label htmlFor="todo-category-select" className="sr-only">
          Category
        </label>
        <select
          id="todo-category-select"
          value={category}
          onChange={(event) => setCategory(event.target.value as TodoCategory)}
          disabled={isSubmitting}
          aria-label="Category"
          data-testid="todo-category-select"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:focus:border-indigo-400 dark:focus:bg-slate-800 sm:w-36"
        >
          {TODO_CATEGORIES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <label htmlFor="todo-due-date-input" className="sr-only">
          Due date
        </label>
        <input
          id="todo-due-date-input"
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          disabled={isSubmitting}
          aria-label="Due date"
          data-testid="todo-due-date-input"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:focus:border-indigo-400 dark:focus:bg-slate-800 sm:w-40"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          data-testid="add-todo-button"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus:ring-offset-slate-900"
        >
          {isSubmitting ? "Adding..." : "Add"}
        </button>
      </div>
      {validationError ? (
        <p
          id="todo-error"
          role="alert"
          data-testid="todo-error"
          className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          {validationError}
        </p>
      ) : null}
    </form>
  );
}
