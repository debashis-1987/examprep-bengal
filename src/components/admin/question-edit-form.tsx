"use client";

import { useState } from "react";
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

  const selectedExam = exams.find((e) => e.id === examId);
  const hasBn = question.bn !== null;

  return (
    <form action={formAction} className="card p-5 sm:p-6">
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

      <div className="mt-5 flex justify-end">
        <button type="submit" className="btn-primary">Save changes</button>
      </div>
    </form>
  );
}
