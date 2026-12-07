"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFormState } from "react-dom";
import { createTestAction, type AdminState } from "@/app/actions/admin";

type Stage = {
  id: string;
  name: string;
  durationMinutes: number;
  negativeMarking: number;
  totalQuestions: number;
};
type Exam = { id: string; shortName: string; stages: Stage[] };
type Question = {
  id: string;
  body: string;
  examId: string;
  examName: string;
  subject: string;
};

const initial: AdminState = {};

export function TestForm({ exams, questions }: { exams: Exam[]; questions: Question[] }) {
  const [state, formAction] = useFormState(createTestAction, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const [examId, setExamId] = useState(exams[0]?.id ?? "");
  const [stageId, setStageId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [duration, setDuration] = useState("60");
  const [negativeMarking, setNegativeMarking] = useState("0.25");

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      setSelected([]);
      setStageId("");
      setDuration("60");
      setNegativeMarking("0.25");
    }
  }, [state.success]);

  const filtered = useMemo(
    () => questions.filter((q) => q.examId === examId),
    [questions, examId]
  );

  const selectedExam = exams.find((e) => e.id === examId);
  const stages = selectedExam?.stages ?? [];

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((q) => selected.includes(q.id));

  const onStageChange = (value: string) => {
    setStageId(value);
    const stage = stages.find((s) => s.id === value);
    if (stage) {
      setDuration(String(stage.durationMinutes));
      setNegativeMarking(String(stage.negativeMarking));
    }
  };

  const activeStage = stages.find((s) => s.id === stageId);

  return (
    <form ref={formRef} action={formAction} className="card p-5 sm:p-6">
      <h2 className="text-base font-bold text-ink-900">Create a mock test</h2>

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
            onChange={(e) => {
              setExamId(e.target.value);
              setSelected([]);
              setStageId("");
              setDuration("60");
              setNegativeMarking("0.25");
            }}
            className="input"
          >
            {exams.map((e) => (
              <option key={e.id} value={e.id}>{e.shortName}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Exam stage (optional)</label>
          <select
            name="stageId"
            value={stageId}
            onChange={(e) => onStageChange(e.target.value)}
            className="input"
            disabled={stages.length === 0}
          >
            <option value="">{stages.length === 0 ? "No stages for this exam" : "Custom (no stage)"}</option>
            {stages.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.durationMinutes} min · {s.negativeMarking > 0 ? `−${s.negativeMarking}` : "no negative"}
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeStage ? (
        <p className="mt-2 text-xs text-ink-400">
          Inheriting from {activeStage.name}: {activeStage.durationMinutes} min,{" "}
          {activeStage.totalQuestions} questions,{" "}
          {activeStage.negativeMarking > 0 ? `−${activeStage.negativeMarking}` : "no negative marking"}.
        </p>
      ) : null}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Title</label>
          <input name="title" required className="input" placeholder="e.g. WBCS Prelims – Mock 2" />
        </div>
        <div>
          <label className="label">Duration (minutes)</label>
          <input
            name="durationMinutes"
            type="number"
            min={1}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            readOnly={!!activeStage}
            required
            className="input"
          />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Negative marking</label>
          <input
            name="negativeMarking"
            type="number"
            step={0.01}
            min={0}
            value={negativeMarking}
            onChange={(e) => setNegativeMarking(e.target.value)}
            readOnly={!!activeStage}
            className="input"
          />
        </div>
        <div>
          <label className="label">Description</label>
          <input name="description" className="input" placeholder="Short description shown to students" />
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <label className="label !mb-0">
            Questions ({selected.length} selected)
          </label>
          {filtered.length > 0 ? (
            <button
              type="button"
              onClick={() =>
                setSelected(allVisibleSelected ? [] : filtered.map((q) => q.id))
              }
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              {allVisibleSelected ? "Clear all" : "Select all"}
            </button>
          ) : null}
        </div>

        <div className="max-h-80 space-y-2 overflow-y-auto rounded-xl border border-ink-200 p-2">
          {filtered.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-ink-400">
              No questions for this exam yet. Add some first.
            </p>
          ) : (
            filtered.map((q) => {
              const on = selected.includes(q.id);
              return (
                <label
                  key={q.id}
                  className={
                    "flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 text-sm transition " +
                    (on ? "bg-brand-50" : "hover:bg-ink-50")
                  }
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggle(q.id)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-ink-300 text-brand-600 focus:ring-brand-300"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-ink-800">{q.body}</span>
                    <span className="text-[11px] text-ink-400">{q.subject}</span>
                  </span>
                  {on ? <input type="hidden" name="questionIds" value={q.id} /> : null}
                </label>
              );
            })
          )}
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <button type="submit" className="btn-primary">
          Create test ({selected.length})
        </button>
      </div>
    </form>
  );
}
