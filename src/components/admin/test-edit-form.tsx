"use client";

import { useActionState } from "react";
import { updateTestAction, type AdminState } from "@/app/actions/admin";

type Test = {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  negativeMarking: number;
  published: boolean;
  questions: number;
  examName: string;
};

const initial: AdminState = {};

export function TestEditForm({ test }: { test: Test }) {
  const [state, formAction] = useActionState(updateTestAction, initial);

  return (
    <form action={formAction} className="card space-y-4 p-5 sm:p-6">
      <input type="hidden" name="id" value={test.id} />

      {state?.error ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>
      ) : null}
      {state?.success ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.success}
        </p>
      ) : null}

      <p className="text-xs text-ink-400">
        {test.examName} · {test.questions} questions linked. Editing here changes the paper's metadata;
        the question list is still set by the import path.
      </p>

      <div>
        <label htmlFor="title" className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-500">
          Title
        </label>
        <input id="title" name="title" defaultValue={test.title} required className="input w-full" />
      </div>

      <div>
        <label htmlFor="description" className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-500">
          Description
        </label>
        <textarea id="description" name="description" defaultValue={test.description} rows={3} className="input w-full" />
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <div>
          <label htmlFor="durationMinutes" className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-500">
            Duration (min)
          </label>
          <input
            id="durationMinutes"
            name="durationMinutes"
            type="number"
            min={1}
            max={300}
            defaultValue={test.durationMinutes}
            className="input w-24"
          />
        </div>
        <div>
          <label htmlFor="negativeMarking" className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-500">
            Negative marking
          </label>
          <input
            id="negativeMarking"
            name="negativeMarking"
            type="number"
            step="0.0001"
            min={0}
            max={1}
            defaultValue={test.negativeMarking}
            className="input w-28"
          />
        </div>
        <label className="mt-5 flex items-center gap-2 text-sm font-medium text-ink-700">
          <input type="checkbox" name="published" defaultChecked={test.published} className="h-4 w-4" />
          Published
        </label>
      </div>

      <div className="pt-1">
        <button type="submit" className="btn-primary">
          Save test
        </button>
      </div>
    </form>
  );
}
