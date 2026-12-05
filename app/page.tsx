import { Suspense } from "react";
import { redirect } from "next/navigation";
import { TodoApp } from "@/components/TodoApp";
import { isAuthenticated } from "@/lib/auth";
import { listTodos } from "@/lib/db";

async function TodoBoard() {
  if (!(await isAuthenticated())) {
    redirect("/login");
  }

  const initialTodos = await listTodos();
  return <TodoApp initialTodos={initialTodos} />;
}

function TodoBoardSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading tasks"
      className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-7"
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-6 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-44 animate-pulse rounded-md bg-slate-100 dark:bg-slate-800/70" />
        </div>
        <div className="h-6 w-16 animate-pulse rounded-full bg-indigo-50 dark:bg-indigo-500/10" />
      </div>
      <div className="space-y-5">
        <div className="h-10 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6">
      <Suspense fallback={<TodoBoardSkeleton />}>
        <TodoBoard />
      </Suspense>
    </main>
  );
}
