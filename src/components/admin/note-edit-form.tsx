"use client";

import { useFormState } from "react-dom";
import { updateNoteAction, type AdminState } from "@/app/actions/admin";

type Note = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  readMinutes: number;
  publishedAt: Date | null;
};

const initial: AdminState = {};

export function NoteEditForm({ note }: { note: Note }) {
  const [state, formAction] = useFormState(updateNoteAction, initial);

  return (
    <form action={formAction} className="card space-y-4 p-5 sm:p-6">
      <input type="hidden" name="id" value={note.id} />

      {state?.error ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>
      ) : null}
      {state?.success ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.success}
        </p>
      ) : null}

      <div>
        <label htmlFor="title" className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-500">
          Title
        </label>
        <input id="title" name="title" defaultValue={note.title} required className="input w-full" />
      </div>

      <div>
        <label htmlFor="summary" className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-500">
          Summary
        </label>
        <textarea id="summary" name="summary" defaultValue={note.summary} rows={3} required className="input w-full" />
      </div>

      <div>
        <label htmlFor="content" className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-500">
          Content (markdown)
        </label>
        <textarea
          id="content"
          name="content"
          defaultValue={note.content}
          rows={18}
          required
          className="input w-full font-mono text-[13px]"
        />
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <div>
          <label htmlFor="readMinutes" className="mb-1 block text-xs font-bold uppercase tracking-wide text-ink-500">
            Read time (min)
          </label>
          <input
            id="readMinutes"
            name="readMinutes"
            type="number"
            min={1}
            max={120}
            defaultValue={note.readMinutes}
            className="input w-24"
          />
        </div>
        <label className="mt-5 flex items-center gap-2 text-sm font-medium text-ink-700">
          <input type="checkbox" name="published" defaultChecked={note.publishedAt !== null} className="h-4 w-4" />
          Published
        </label>
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button type="submit" className="btn-primary">
          Save note
        </button>
        <span className="text-xs text-ink-400">/notes/{note.slug}</span>
      </div>
    </form>
  );
}
