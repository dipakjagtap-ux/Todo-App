import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { isAuthenticated, isLoginLocked } from "@/lib/auth";

async function LoginGate() {
  if (await isAuthenticated()) {
    redirect("/");
  }
  const locked = await isLoginLocked();
  return <LoginForm initialLocked={locked} />;
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6">
      <Suspense fallback={<LoginForm />}>
        <LoginGate />
      </Suspense>
    </main>
  );
}
