"use client";

import { useTransition } from "react";
import { startAttemptAction } from "@/app/actions/tests";

export function StartTestButton({ testId }: { testId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => void startAttemptAction(testId))}
      className="btn-primary w-full sm:w-auto"
    >
      {pending ? "Starting…" : "Start test"}
    </button>
  );
}
