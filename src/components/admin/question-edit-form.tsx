"use client";

import { useRef, useState } from "react";
import { useFormState } from "react-dom";
import { updateQuestionAction, type AdminState } from "@/app/actions/admin";
import { ImageField } from "@/components/admin/image-field";
import { cn } from "@/lib/utils";

type Exam = {
  id: string;
  shortName: string;
  subjects: { id: string; name: string }[];
  topics: { id: string; nameEn: string; path: string }[];
};

type TextBlock = {
  stem: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  explanation: string;
};

type QuestionData = {
  id: string;
  examId: string;
  subjectId: string | null;
  topicId: string | null;
  correctOption: "A" | "B" | "C" | "D";
  difficulty: "EASY" | "MEDIUM" | "HARD";
  imageUrl: string | null;
  en: TextBlock;
  bn: TextBlock | null;
};

const initial: AdminState = {};
type LangTab = "en" | "bn";

export function QuestionEditForm({
  exams,
  question,
}: {
  exams: Exam[];
  question: QuestionData;
}) {
  const [state, formAction] = useFormState(updateQuestionAction, initial);
  const [examId, setExamId] = useState(question.examId);
  const [tab, setTab] = useState<LangTab>("en");
  const formRef = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<{
    stem: string;
    options: Record<"A" | "B" | "C" | "D", string>;
    correct: string;
    explanation: string;
  } | null>(null);

  const showPreview = () => {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    const value = (enName: string, bnName: string) => {
      const bnValue = String(data.get(bnName) ?? "");
      const enValue = String(data.get(enName) ?? "");
      return tab === "bn" && bnValue ? bnValue : enValue;
    };
    setPreview({
      stem: value("body", "bnStem"),
      options: {
        A: value("optionA", "bnOptionA"),
        B: value("optionB", "bnOptionB"),
        C: value("optionC", "bnOptionC"),
        D: value("optionD", "bnOptionD"),
      },
      correct: String(data.get("correctOption") ?? ""),
      explanation: value("explanation", "bnExplanation"),
    });
  };

  const selectedExam = exams.find((e) => e.id === examId);
  const hasBn = question.bn !== null;

  return (
    <form ref={formRef} action={formAction} className="card p-5 sm:p-6">
      <input type="hidden" name="id" value={question.id} />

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
          <select name="subjectId" defaultValue={question.subjectId ?? ""} className="input">
            <option value="">General</option>
            {selectedExam?.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">Topic</label>
          <select name="topicId" defaultValue={question.topicId ?? ""} className="input">
            <option value="">None</option>
            {selectedExam?.topics.map((t) => (
              <option key={t.id} value={t.id}>{t.nameEn}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Correct option</label>
          <select name="correctOption" defaultValue={question.correctOption} className="input">
            {(["A", "B", "C", "D"] as const).map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Difficulty</label>
          <select name="difficulty" defaultValue={question.difficulty} className="input">
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
      </div>

      <div className="mt-4">
        <ImageField defaultValue={question.imageUrl ?? ""} />
      </div>

      <div className="mt-4 flex items-center gap-1 border-b border-ink-200" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "en"}
          onClick={() => setTab("en")}
          className={cn(
            "-mb-px border-b-2 px-3 py-2 text-sm font-semibold transition",
            tab === "en"
              ? "border-brand-600 text-brand-700"
              : "border-transparent text-ink-500 hover:text-ink-800"
          )}
        >
          English
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "bn"}
          onClick={() => setTab("bn")}
          lang="bn"
          className={cn(
            "-mb-px border-b-2 px-3 py-2 text-sm font-semibold transition bn",
            tab === "bn"
              ? "border-brand-600 text-brand-700"
              : "border-transparent text-ink-500 hover:text-ink-800"
          )}
        >
          বাংলা <span className="font-normal text-ink-400">{hasBn ? "" : "(optional)"}</span>
        </button>
      </div>

      <div className={tab === "en" ? "block" : "hidden"}>
        <div className="mt-4">
          <label className="label">Question (English)</label>
          <textarea
            name="body"
            rows={2}
            defaultValue={question.en.stem}
            className="input resize-y"
            placeholder="Enter the question text…"
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(["A", "B", "C", "D"] as const).map((key) => (
            <div key={key}>
              <label className="label">Option {key}</label>
              <input
                name={`option${key}`}
                defaultValue={question.en[`option${key}` as keyof TextBlock]}
                className="input"
                placeholder={`Option ${key}`}
              />
            </div>
          ))}
        </div>

        <div className="mt-4">
          <label className="label">Explanation</label>
          <textarea
            name="explanation"
            rows={2}
            defaultValue={question.en.explanation}
            className="input resize-y"
            placeholder="Why is this the answer?"
          />
        </div>
      </div>

      <div className={tab === "bn" ? "block" : "hidden"}>
        <p className="mt-3 text-xs text-ink-400">
          Optional. If you fill any Bengali field, fill all six (stem, four options, explanation).
          An empty form leaves any existing translation unchanged.
        </p>
        <div className="mt-4">
          <label className="label">প্রশ্ন (Bengali stem)</label>
          <textarea
            name="bnStem"
            rows={2}
            defaultValue={question.bn?.stem ?? ""}
            className="input resize-y bn"
            lang="bn"
            placeholder="বাংলায় প্রশ্ন লিখুন…"
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(["A", "B", "C", "D"] as const).map((key) => (
            <div key={key}>
              <label className="label">Option {key} (বাংলা)</label>
              <input
                name={`bnOption${key}`}
                defaultValue={question.bn ? question.bn[`option${key}` as keyof TextBlock] : ""}
                className="input bn"
                lang="bn"
                placeholder={`বিকল্প ${key}`}
              />
            </div>
          ))}
        </div>

        <div className="mt-4">
          <label className="label">ব্যাখ্যা (Bengali explanation)</label>
          <textarea
            name="bnExplanation"
            rows={2}
            defaultValue={question.bn?.explanation ?? ""}
            className="input resize-y bn"
            lang="bn"
            placeholder="উত্তরের ব্যাখ্যা লিখুন…"
          />
        </div>
      </div>

      {preview ? (
        <div className="mt-6 rounded-xl border border-ink-200 bg-ink-50/60 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-400">Student preview</p>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="text-xs font-semibold text-ink-500 hover:text-ink-800"
            >
              Close
            </button>
          </div>
          <p className="mt-3 text-sm font-semibold leading-relaxed text-ink-900">
            {preview.stem}
          </p>
          <div className="mt-3 space-y-2">
            {(["A", "B", "C", "D"] as const).map((key) => (
              <div
                key={key}
                className={
                  "flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm " +
                  (preview.correct === key
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-ink-200 bg-white text-ink-700")
                }
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-current/30 text-xs font-bold">
                  {key}
                </span>
                <span className="flex-1">{preview.options[key]}</span>
                {preview.correct === key ? <span className="text-[11px] font-bold">correct</span> : null}
              </div>
            ))}
          </div>
          {preview.explanation ? (
            <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs leading-relaxed text-ink-600">
              <span className="font-semibold text-ink-800">Explanation: </span>
              {preview.explanation}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={showPreview} className="btn-secondary">
          Preview
        </button>
        <button type="submit" className="btn-primary">Save changes</button>
      </div>
    </form>
  );
}
