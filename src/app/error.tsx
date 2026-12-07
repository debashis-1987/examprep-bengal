"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="grid min-h-[60vh] place-items-center px-5 py-16">
      <div className="text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">
         Something went wrong
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          {error.message || "An unexpected error occurred."}
        </p>
        <button onClick={reset} className="btn-primary mt-6">
          Try again
        </button>
      </div>
    </div>
  );
}
