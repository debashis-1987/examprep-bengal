import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Log in" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="w-full max-w-md">
      <div className="card p-7 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Welcome back</h1>
        <p className="mt-1.5 text-sm text-ink-500">Log in to continue your preparation.</p>
        <div className="mt-6">
          <LoginForm />
        </div>
      </div>

      {/* Demo credentials are development-only. Printing them here on a public deployment
          handed every visitor an admin login. */}
      {process.env.NODE_ENV !== "production" && process.env.SEED_DEMO === "1" ? (
        <div className="mt-4 rounded-xl border border-dashed border-ink-200 bg-white/60 px-4 py-3 text-xs text-ink-500">
          <p className="font-semibold text-ink-600">Demo accounts (development)</p>
          <p className="mt-1">Student — student@examprep.in</p>
          <p>Admin — admin@examprep.in</p>
          <p className="mt-1">Passwords come from SEED_DEMO_PASSWORD.</p>
        </div>
      ) : null}
    </div>
  );
}
