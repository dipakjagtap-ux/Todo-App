"use client";

interface UndoToastProps {
  todoId: string;
  isUndoing?: boolean;
  onUndo: () => void;
}

export function UndoToast({
  todoId,
  isUndoing = false,
  onUndo,
}: UndoToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="undo-toast"
      data-todo-id={todoId}
      className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 shadow-lg dark:border-slate-700 dark:bg-slate-800"
    >
      <span data-testid="undo-toast-message" className="font-medium">
        Task deleted
      </span>
      <button
        type="button"
        onClick={onUndo}
        disabled={isUndoing}
        data-testid="undo-delete-button"
        className="rounded-lg bg-indigo-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-slate-800"
      >
        Undo
      </button>
    </div>
  );
}
