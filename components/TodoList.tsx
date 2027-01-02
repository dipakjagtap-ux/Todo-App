"use client";

import { useEffect, useRef, useState } from "react";
import {
  MAX_TASK_LENGTH,
  TASK_LENGTH_ERROR,
  TODO_PRIORITIES,
} from "@/lib/constants";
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
  onToggleCompleted: (id: string, completed: boolean) => Promise<void>;
  onUpdateTodoText: (id: string, text: string) => Promise<void>;
  onUpdatePriority: (id: string, priority: TodoPriority) => Promise<void>;
  onDeleteTodo: (id: string) => Promise<void> | void;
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
  onUpdateTodoText: (id: string, text: string) => Promise<void>;
  onUpdatePriority: (id: string, priority: TodoPriority) => Promise<void>;
  onDeleteTodo: (id: string) => Promise<void> | void;
}

function TodoItemRow({
  todo,
  onToggleCompleted,
  onUpdateTodoText,
  onUpdatePriority,
  onDeleteTodo,
}: TodoItemRowProps) {
  const [isToggling, setIsToggling] = useState(false);
  const [isUpdatingPriority, setIsUpdatingPriority] = useState(false);
  const [isPriorityMenuOpen, setIsPriorityMenuOpen] = useState(false);
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState(todo.text);
  const [editError, setEditError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const priorityMenuRef = useRef<HTMLDivElement | null>(null);
  const actionsMenuRef = useRef<HTMLDivElement | null>(null);
  const styles = PRIORITY_STYLES[todo.priority];

  useEffect(() => {
    if (!isPriorityMenuOpen && !isActionsMenuOpen) {
      return;
    }

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        isPriorityMenuOpen &&
        priorityMenuRef.current &&
        !priorityMenuRef.current.contains(target)
      ) {
        setIsPriorityMenuOpen(false);
      }
      if (
        isActionsMenuOpen &&
        actionsMenuRef.current &&
        !actionsMenuRef.current.contains(target)
      ) {
        setIsActionsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPriorityMenuOpen(false);
        setIsActionsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPriorityMenuOpen, isActionsMenuOpen]);

  const handleToggleCompleted = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const nextCompleted = event.target.checked;
    if (isToggling || isSaving) {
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

  const handleSelectPriority = async (nextPriority: TodoPriority) => {
    setIsPriorityMenuOpen(false);
    if (nextPriority === todo.priority || isUpdatingPriority) {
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

  const handleStartEdit = () => {
    setIsPriorityMenuOpen(false);
    setIsActionsMenuOpen(false);
    setDraftText(todo.text);
    setEditError(null);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (isSaving) {
      return;
    }
    setDraftText(todo.text);
    setEditError(null);
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    if (isSaving) {
      return;
    }

    const trimmed = draftText.trim();
    if (!trimmed) {
      setEditError("Task text cannot be empty.");
      return;
    }
    if (trimmed.length > MAX_TASK_LENGTH) {
      setEditError(TASK_LENGTH_ERROR);
      return;
    }
    if (trimmed === todo.text) {
      setEditError(null);
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    setEditError(null);
    try {
      await onUpdateTodoText(todo.id, trimmed);
      setIsEditing(false);
    } catch (error) {
      setEditError(
        error instanceof Error ? error.message : "Failed to update task."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <li
      data-testid="todo-item"
      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm transition-colors last:rounded-b-xl ${styles.row}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={handleToggleCompleted}
          disabled={isToggling || isSaving}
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
        {isEditing ? (
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={draftText}
              onChange={(event) => {
                setDraftText(event.target.value);
                if (editError) {
                  setEditError(null);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void handleSaveEdit();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  handleCancelEdit();
                }
              }}
              autoFocus
              disabled={isSaving}
              aria-label={`Edit task "${todo.text}"`}
              aria-invalid={Boolean(editError)}
              data-testid={`edit-todo-input-${todo.id}`}
              className="w-full rounded-lg border border-indigo-400 bg-white px-2.5 py-1 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60 dark:border-indigo-500 dark:bg-slate-800 dark:text-slate-100"
            />
            {editError ? (
              <p
                role="alert"
                data-testid={`edit-todo-error-${todo.id}`}
                className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                {editError}
              </p>
            ) : null}
          </div>
        ) : (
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
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div ref={priorityMenuRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsActionsMenuOpen(false);
              setIsPriorityMenuOpen((prev) => !prev);
            }}
            disabled={isToggling || isSaving || isUpdatingPriority}
            data-priority={todo.priority}
            data-testid={`todo-priority-badge-${todo.id}`}
            aria-haspopup="menu"
            aria-expanded={isPriorityMenuOpen}
            aria-label={`Priority ${todo.priority}, change priority for "${todo.text}"`}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset transition hover:opacity-85 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60 ${styles.badge}`}
          >
            <span>{todo.priority}</span>
            <span
              aria-hidden="true"
              className="text-[10px] leading-none opacity-70"
            >
              ▾
            </span>
          </button>

          {isPriorityMenuOpen ? (
            <div
              role="menu"
              aria-label={`Select priority for "${todo.text}"`}
              data-testid={`priority-menu-${todo.id}`}
              className="absolute right-0 top-full z-20 mt-1.5 w-28 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-800"
            >
              {TODO_PRIORITIES.map((option) => {
                const isSelected = todo.priority === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => void handleSelectPriority(option)}
                    data-testid={`priority-option-${todo.id}-${option.toLowerCase()}`}
                    className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs transition hover:bg-slate-100 dark:hover:bg-slate-700/70 ${
                      isSelected
                        ? "font-semibold text-indigo-600 dark:text-indigo-400"
                        : "text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${PRIORITY_STYLES[option].dot}`}
                      />
                      {option}
                    </span>
                    {isSelected ? <span aria-hidden="true">✓</span> : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {isEditing ? (
          <>
            <button
              type="button"
              onClick={() => void handleSaveEdit()}
              disabled={isSaving}
              aria-label={`Save "${todo.text}"`}
              data-testid={`save-todo-${todo.id}`}
              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              onClick={handleCancelEdit}
              disabled={isSaving}
              aria-label={`Cancel editing "${todo.text}"`}
              data-testid={`cancel-todo-${todo.id}`}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
          </>
        ) : (
          <div ref={actionsMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsPriorityMenuOpen(false);
                setIsActionsMenuOpen((prev) => !prev);
              }}
              disabled={isToggling}
              aria-haspopup="menu"
              aria-expanded={isActionsMenuOpen}
              aria-label={`Actions for "${todo.text}"`}
              data-testid={`task-menu-button-${todo.id}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-semibold leading-none text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              ⋮
            </button>

            {isActionsMenuOpen ? (
              <div
                role="menu"
                aria-label={`Task actions for "${todo.text}"`}
                data-testid={`task-menu-${todo.id}`}
                className="absolute right-0 top-full z-20 mt-1.5 w-28 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleStartEdit}
                  aria-label={`Edit "${todo.text}"`}
                  data-testid={`edit-todo-${todo.id}`}
                  className="flex w-full items-center px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700/70"
                >
                  Edit
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsActionsMenuOpen(false);
                    void onDeleteTodo(todo.id);
                  }}
                  aria-label={`Delete "${todo.text}"`}
                  data-testid={`delete-todo-${todo.id}`}
                  className="flex w-full items-center px-3 py-1.5 text-left text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  Delete
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </li>
  );
}

export function TodoList({
  todos,
  searchQuery = "",
  priorityFilter = "All",
  onToggleCompleted,
  onUpdateTodoText,
  onUpdatePriority,
  onDeleteTodo,
}: TodoListProps) {
  const sortedTodos = filterAndSortTodos(todos, searchQuery, priorityFilter);
  const completedCount = todos.filter((todo) => todo.completed).length;
  const taskLabel = todos.length === 1 ? "task" : "tasks";

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div
        data-testid="todo-summary-bar"
        className="flex flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-slate-200/80 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <span
          data-testid="todo-summary-count"
          className="font-medium text-slate-600 dark:text-slate-300"
        >
          {todos.length} {taskLabel} · {completedCount} completed
        </span>
      </div>

      <ul
        data-testid="todo-list"
        aria-label="Task list"
        className="divide-y divide-slate-100 rounded-b-xl bg-slate-50/50 dark:divide-slate-800 dark:bg-slate-800/30"
      >
        {todos.length === 0 ? (
          <li
            data-testid="todo-empty-state"
            className="rounded-b-xl px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
          >
            No tasks yet. Add one above to get started.
          </li>
        ) : sortedTodos.length === 0 ? (
          <li
            data-testid="todo-empty-search"
            className="rounded-b-xl px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
          >
            No matching tasks found.
          </li>
        ) : (
          sortedTodos.map((todo) => (
            <TodoItemRow
              key={todo.id}
              todo={todo}
              onToggleCompleted={onToggleCompleted}
              onUpdateTodoText={onUpdateTodoText}
              onUpdatePriority={onUpdatePriority}
              onDeleteTodo={onDeleteTodo}
            />
          ))
        )}
      </ul>
    </div>
  );
}
