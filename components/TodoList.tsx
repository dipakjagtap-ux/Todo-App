"use client";

import { useState } from "react";
import { TODO_CATEGORY_FILTER_OPTIONS } from "@/lib/constants";
import type { Todo, TodoCategory } from "@/types/todo";

type CategoryFilter = (typeof TODO_CATEGORY_FILTER_OPTIONS)[number];

interface TodoListProps {
  todos: Todo[];
}

const CATEGORY_BADGE_STYLES: Record<TodoCategory, string> = {
  Work: "bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20",
  Personal:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20",
  Shopping:
    "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-400/20",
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

export function TodoList({ todos }: TodoListProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("All");

  const filteredTodos =
    selectedCategory === "All"
      ? todos
      : todos.filter((todo) => todo.category === selectedCategory);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor="todo-category-filter"
          className="text-xs font-medium text-slate-600 dark:text-slate-400"
        >
          Filter by category
        </label>
        <select
          id="todo-category-filter"
          value={selectedCategory}
          onChange={(event) =>
            setSelectedCategory(event.target.value as CategoryFilter)
          }
          aria-label="Filter tasks by category"
          data-testid="todo-category-filter"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {TODO_CATEGORY_FILTER_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <ul
        data-testid="todo-list"
        aria-label="Task list"
        className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900"
      >
        {filteredTodos.length === 0 ? (
          <li className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {todos.length === 0
              ? "No tasks yet. Add one above to get started."
              : `No tasks in ${selectedCategory} category.`}
          </li>
        ) : (
          filteredTodos.map((todo) => (
            <li
              key={todo.id}
              data-testid="todo-item"
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-slate-800 transition-colors hover:bg-slate-50/70 dark:text-slate-200 dark:hover:bg-slate-800/50"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400"
                />
                <div className="min-w-0 flex-1">
                  <span className="block break-words leading-relaxed">
                    {todo.text}
                  </span>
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

              <span
                data-testid="todo-category-badge"
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                  CATEGORY_BADGE_STYLES[todo.category]
                }`}
              >
                {todo.category}
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
