"use client";

import { useEffect, useRef, useState } from "react";
import { useFormState } from "react-dom";
import { createNoteAction, type AdminState } from "@/app/actions/admin";

type Exam = {
  id: string;
  shortName: string;
  subjects: { id: string; name: string }[];
};

const initial: AdminState = {};

export function NoteForm({ exams }: { exams: Exam[] }) {
  const [state, formAction] = useFormState(createNoteAction, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const [examId, setExamId] = useState(exams[0]?.id ?? "");

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  const selectedExam = exams.find((e) => e.id === examId);

  return (
    <form ref={formRef} action={formAction} className="card p-5 sm:p-6">
      <h2 className="text-base font-bold text-ink-900">Publish a note</h2>

      {state?.error ? (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.success}
        </p>
      ) : null}

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">Exam</label>
          <select name="examId" value={examId} onChange={(e) => setExamId(e.target.value)} className="input">
            {exams.map((e) => (
              <option key={e.id} value={e.id}>{e.shortName}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Subject</label>
          <select name="subjectId" className="input">
            <option value="">General</option>
            {selectedExam?.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Read minutes</label>
          <input name="readMinutes" type="number" min={1} defaultValue={5} className="input" />
        </div>
      </div>

      <div className="mt-4">
        <label className="label">Title</label>
        <input name="title" required className="input" placeholder="e.g. Mughal Empire — Key Facts" />
      </div>

      <div className="mt-4">
        <label className="label">Summary</label>
        <input name="summary" required className="input" placeholder="One-line summary shown on the card" />
      </div>

      <div className="mt-4">
        <label className="label">Content (Markdown: ## headings, - bullets, **bold**)</label>
        <textarea name="content" required rows={8} className="input resize-y font-mono text-[13px]" placeholder={"## Section\n- Point one\n- Point two"} />
      </div>

      <div className="mt-5 flex justify-end">
        <button type="submit" className="btn-primary">Publish note</button>
      </div>
    </form>
  );
}
