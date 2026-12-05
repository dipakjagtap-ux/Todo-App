import type { TodoPriority } from "@/types/todo";

export const MAX_TASK_LENGTH = 30;
export const TASK_LENGTH_ERROR = "Task cannot exceed 30 characters";

export const TODO_PRIORITIES: readonly TodoPriority[] = [
  "Low",
  "Medium",
  "High",
];
export const DEFAULT_TODO_PRIORITY: TodoPriority = "Medium";

export const INVALID_CREDENTIALS_ERROR =
  "Invalid username or password. Please try again.";
export const TOO_MANY_ATTEMPTS_ERROR =
  "Too many failed attempts. Try again later.";
