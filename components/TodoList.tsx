import type { Todo } from "@/types/todo";

interface TodoListProps {
  todos: Todo[];
}

export function TodoList({ todos }: TodoListProps) {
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
          <li
            key={todo.id}
            data-testid="todo-item"
            className="flex items-start gap-3 px-4 py-3 text-sm text-slate-800 transition-colors hover:bg-white dark:text-slate-200 dark:hover:bg-slate-800/60"
          >
            <span
              aria-hidden="true"
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400"
            />
            <span className="min-w-0 flex-1 break-words leading-relaxed">
              {todo.text}
            </span>
          </li>
        ))
      )}
    </ul>
  );
}
