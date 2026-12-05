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
      className="flex min-h-screen w-full flex-1 flex-col bg-slate-50 dark:bg-slate-950"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-10">
        <div className="space-y-2">
          <div className="h-6 w-32 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-48 animate-pulse rounded-md bg-slate-100 dark:bg-slate-800/70" />
        </div>
        <div className="h-7 w-24 animate-pulse rounded-full bg-indigo-50 dark:bg-indigo-500/10" />
      </div>
      <div className="flex-1 space-y-6 px-6 py-6 sm:px-10 sm:py-8">
        <div className="h-11 w-full animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800" />
        <div className="h-48 w-full animate-pulse rounded-xl bg-slate-200/50 dark:bg-slate-800/70" />
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <main className="flex min-h-screen w-full flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Suspense fallback={<TodoBoardSkeleton />}>
        <TodoBoard />
      </Suspense>
    </main>
  );
}
