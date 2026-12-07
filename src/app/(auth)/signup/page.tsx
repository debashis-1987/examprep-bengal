import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SignupForm } from "@/components/signup-form";

export const metadata = { title: "Create account" };

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="w-full max-w-md">
      <div className="card p-7 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Create your account</h1>
        <p className="mt-1.5 text-sm text-ink-500">
          Free to start — take mock tests and track your progress.
        </p>
        <div className="mt-6">
          <SignupForm />
        </div>
      </div>
    </div>
  );
}
