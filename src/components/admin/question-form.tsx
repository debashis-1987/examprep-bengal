"use client";

import { useEffect, useRef, useState } from "react";
import { useFormState } from "react-dom";
import { createQuestionAction, type AdminState } from "@/app/actions/admin";

type Exam = {
  id: string;
  shortName: string;
  subjects: { id: string; name: string }[];
};

const initial: AdminState = {};

export function QuestionForm({ exams }: { exams: Exam[] }) {
  const [state, formAction] = useFormState(createQuestionAction, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const [examId, setExamId] = useState(exams[0]?.id ?? "");

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  const selectedExam = exams.find((e) => e.id === examId);

  return (
    <form ref={formRef} action={formAction} className="card p-5 sm:p-6">
      <h2 className="text-base font-bold text-ink-900">Add a question</h2>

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

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Exam</label>
          <select
            name="examId"
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            className="input"
          >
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
      </div>

      <div className="mt-4">
        <label className="label">Question</label>
        <textarea name="body" required rows={2} className="input resize-y" placeholder="Enter the question text…" />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {(["A", "B", "C", "D"] as const).map((key) => (
          <div key={key}>
            <label className="label">Option {key}</label>
            <input name={`option${key}`} required className="input" placeholder={`Option ${key}`} />
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Correct option</label>
          <select name="correctOption" className="input">
            {(["A", "B", "C", "D"] as const).map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Difficulty</label>
          <select name="difficulty" defaultValue="MEDIUM" className="input">
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
      </div>

      <div className="mt-4">
        <label className="label">Explanation</label>
        <textarea name="explanation" required rows={2} className="input resize-y" placeholder="Why is this the answer?" />
      </div>

      <div className="mt-5 flex justify-end">
        <button type="submit" className="btn-primary">Add question</button>
      </div>
    </form>
  );
}
