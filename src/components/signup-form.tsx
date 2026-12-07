"use client";

import { useFormState } from "react-dom";
import Link from "next/link";
import { signupAction, type AuthState } from "@/app/actions/auth";

const initial: AuthState = {};

export function SignupForm() {
  const [state, formAction] = useFormState(signupAction, initial);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
          {state.error}
        </p>
      ) : null}

      <div>
        <label htmlFor="name" className="label">Full name</label>
        <input id="name" name="name" type="text" autoComplete="name" required className="input" placeholder="Your name" />
      </div>

      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="you@example.com" />
      </div>

      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={6} className="input" placeholder="At least 6 characters" />
      </div>

      <button type="submit" className="btn-primary w-full">Create account</button>

      <p className="text-center text-sm text-ink-500">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Log in
        </Link>
      </p>
    </form>
  );
}
