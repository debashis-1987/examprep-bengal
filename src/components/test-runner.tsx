"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveAnswerAction, submitAttemptAction } from "@/app/actions/tests";
import { formatDuration } from "@/lib/utils";
import { OPTION_KEYS, type OptionKey } from "@/lib/scoring";
import type { Lang } from "@/lib/i18n";

type Question = {
  textLang: "en" | "bn";
  id: string;
  stem: string;
  imageUrl: string | null;
  options: Record<OptionKey, string>;
  subject: string;
};

type AnswerState = { selected: string | null; marked: boolean };

export function TestRunner({
  attemptId,
  title,
  examName,
  questions,
  initialAnswers,
  deadline,
  marksPerQuestion,
  negativeMarking,
  lang,
}: {
  attemptId: string;
  title: string;
  examName: string;
  questions: Question[];
  initialAnswers: Record<string, AnswerState>;
  deadline: number;
  marksPerQuestion: number;
  negativeMarking: number;
  lang: Lang;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>(() => {
    const base: Record<string, AnswerState> = {};
    for (const q of questions) {
      base[q.id] = initialAnswers[q.id] ?? { selected: null, marked: false };
    }
    return base;
  });
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.round((deadline - Date.now()) / 1000))
  );
  const [showPalette, setShowPalette] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [pending, startTransition] = useTransition();
  const submittedRef = useRef(false);

  const current = questions[index];

  const stats = useMemo(() => {
    let answered = 0;
    let marked = 0;
    for (const q of questions) {
      const a = answers[q.id];
      if (a?.selected) answered += 1;
      if (a?.marked) marked += 1;
    }
    return { answered, marked, total: questions.length };
  }, [answers, questions]);

  const persist = useCallback(
    (questionId: string, state: AnswerState) => {
      void saveAnswerAction({
        attemptId,
        questionId,
        selectedOption: state.selected,
        markedForReview: state.marked,
        timeSpentSec: 0,
      });
    },
    [attemptId]
  );

  const submit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    startTransition(() => void submitAttemptAction(attemptId));
  }, [attemptId]);

  useEffect(() => {
    const timer = setInterval(() => {
      const next = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setRemaining(next);
      if (next <= 0) {
        clearInterval(timer);
        submit();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline, submit]);

  const select = (option: string) => {
    const next: AnswerState = { ...answers[current.id], selected: option };
    setAnswers((prev) => ({ ...prev, [current.id]: next }));
    persist(current.id, next);
  };

  const clear = () => {
    const next: AnswerState = { selected: null, marked: answers[current.id]?.marked ?? false };
    setAnswers((prev) => ({ ...prev, [current.id]: next }));
    persist(current.id, next);
  };

  const toggleMark = () => {
    const next: AnswerState = {
      selected: answers[current.id]?.selected ?? null,
      marked: !answers[current.id]?.marked,
    };
    setAnswers((prev) => ({ ...prev, [current.id]: next }));
    persist(current.id, next);
  };

  const goTo = (i: number) => {
    setIndex(Math.max(0, Math.min(questions.length - 1, i)));
    setShowPalette(false);
  };

  const lowTime = remaining <= 60;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-ink-200 bg-white">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink-900">{title}</p>
            <p className="text-xs text-ink-400">{examName} · {stats.total} questions</p>
          </div>
          <div className="flex items-center gap-2.5">
            <div
              className={
                "flex items-center gap-2 rounded-xl px-3.5 py-2 font-mono text-base font-bold tabular-nums " +
                (lowTime ? "bg-rose-50 text-rose-600" : "bg-ink-100 text-ink-800")
              }
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              {formatDuration(remaining)}
            </div>
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="btn-primary hidden sm:inline-flex"
            >
              Submit test
            </button>
            <button
              type="button"
              onClick={() => setShowPalette((v) => !v)}
              className="btn-secondary lg:hidden"
            >
              {showPalette ? "Close" : "Palette"}
            </button>
          </div>
        </div>
      </header>

      <div className="container-page flex-1 py-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_17rem]">
          <div className="card flex flex-col p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-ink-400">
                Question {index + 1} of {questions.length}
              </span>
              <span className="chip bg-brand-50 text-brand-700">{current.subject}</span>
            </div>

            <p
              lang={current.textLang}
              className={
                "mt-4 text-[15px] font-semibold leading-relaxed text-ink-900 sm:text-base" +
                (current.textLang === "bn" ? " bn" : "")
              }
            >
              {current.stem}
            </p>

            {current.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={current.imageUrl}
                alt="Question figure"
                className="mt-4 max-h-72 w-auto max-w-full rounded-xl border border-ink-200 bg-white object-contain"
              />
            ) : null}

            <div className="mt-5 space-y-2.5">
              {OPTION_KEYS.map((key) => {
                const selected = answers[current.id]?.selected === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => select(key)}
                    className={
                      "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition " +
                      (selected
                        ? "border-brand-400 bg-brand-50/70 text-ink-900 ring-2 ring-brand-100"
                        : "border-ink-200 text-ink-700 hover:border-ink-300 hover:bg-ink-50")
                    }
                  >
                    <span
                      className={
                        "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-bold " +
                        (selected
                          ? "border-brand-500 bg-brand-500 text-white"
                          : "border-ink-300 text-ink-500")
                      }
                    >
                      {key}
                    </span>
                    <span lang={current.textLang} className={current.textLang === "bn" ? "bn" : undefined}>
                      {current.options[key]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-8">
              <button
                type="button"
                onClick={() => goTo(index - 1)}
                disabled={index === 0}
                className="btn-secondary disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => goTo(index + 1)}
                disabled={index === questions.length - 1}
                className="btn-primary disabled:opacity-40"
              >
                Save &amp; Next
              </button>
              <button type="button" onClick={clear} className="btn-ghost">
                Clear
              </button>
              <button
                type="button"
                onClick={toggleMark}
                className={
                  "btn ml-auto " +
                  (answers[current.id]?.marked
                    ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                    : "border border-ink-200 bg-white text-ink-600 hover:bg-ink-50")
                }
              >
                {answers[current.id]?.marked ? "Marked" : "Mark for review"}
              </button>
            </div>
          </div>

          <aside className={(showPalette ? "block" : "hidden") + " lg:block"}>
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink-900">Question palette</h3>
                <span className="text-xs font-semibold text-ink-400">
                  {stats.answered}/{stats.total} answered
                </span>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2">
                {questions.map((q, i) => {
                  const a = answers[q.id];
                  const isCurrent = i === index;
                  const answered = Boolean(a?.selected);
                  const marked = a?.marked;
                  let cls =
                    "border-ink-200 bg-white text-ink-500 hover:border-ink-300";
                  if (answered) cls = "border-emerald-300 bg-emerald-50 text-emerald-700";
                  if (marked) cls = "border-amber-300 bg-amber-50 text-amber-700";
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => goTo(i)}
                      className={
                        "relative grid h-9 w-9 place-items-center rounded-lg border text-xs font-bold transition " +
                        cls +
                        (isCurrent ? " ring-2 ring-brand-400 ring-offset-1" : "")
                      }
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 space-y-2 border-t border-ink-100 pt-4 text-xs text-ink-500">
                <LegendRow color="bg-emerald-400" label={`Answered (${stats.answered})`} />
                <LegendRow color="bg-amber-400" label={`Marked (${stats.marked})`} />
                <LegendRow color="bg-ink-200" label={`Not answered (${stats.total - stats.answered})`} />
              </div>

              <div className="mt-5 rounded-xl bg-ink-50 px-3.5 py-3 text-xs text-ink-500">
                +{marksPerQuestion} for correct · −{negativeMarking} for wrong
              </div>

              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="btn-primary mt-4 w-full"
              >
                Submit test
              </button>
            </div>
          </aside>
        </div>
      </div>

      {confirmSubmit ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lift">
            <h3 className="text-lg font-extrabold text-ink-900">Submit this test?</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-500">
              You have answered <strong className="text-ink-800">{stats.answered}</strong> of{" "}
              {stats.total} questions. Once submitted you cannot change your answers.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-ink-50 p-3 text-center text-xs">
              <div>
                <p className="text-base font-bold text-emerald-600">{stats.answered}</p>
                <p className="text-ink-400">Answered</p>
              </div>
              <div>
                <p className="text-base font-bold text-amber-600">{stats.marked}</p>
                <p className="text-ink-400">Marked</p>
              </div>
              <div>
                <p className="text-base font-bold text-ink-600">{stats.total - stats.answered}</p>
                <p className="text-ink-400">Skipped</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmSubmit(false)} className="btn-secondary">
                Keep going
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={pending}
                className="btn-primary"
              >
                {pending ? "Submitting…" : "Submit now"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function LegendRow({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={"h-2.5 w-2.5 rounded-sm " + color} />
      {label}
    </div>
  );
}
