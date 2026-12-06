export type TodoCategory = "Work" | "Personal" | "Shopping";

export interface Todo {
  id: string;
  text: string;
  category: TodoCategory;
  dueDate: string | null;
  createdAt: number;
}
