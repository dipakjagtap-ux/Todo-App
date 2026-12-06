import type { TodoCategory } from "@/types/todo";

export const MAX_TASK_LENGTH = 50;
export const TASK_LENGTH_ERROR = "Title must be 50 characters or less";

export const TODO_CATEGORIES: readonly TodoCategory[] = [
  "Work",
  "Personal",
  "Shopping",
];
export const DEFAULT_TODO_CATEGORY: TodoCategory = "Work";
export const TODO_CATEGORY_FILTER_OPTIONS = [
  "All",
  ...TODO_CATEGORIES,
] as const;

export const INVALID_CREDENTIALS_ERROR =
  "Invalid username or password. Please try again.";
export const TOO_MANY_ATTEMPTS_ERROR =
  "Too many failed attempts. Try again later.";
