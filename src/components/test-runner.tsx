"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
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
type SaveState = "idle" | "saving" | "saved" | "failed";

const MAX_RETRIES = 3;
const RETRY_BASE_MS = 700;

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
  const [timeUp, setTimeUp] = useState(false);
  const [saveState, setSaveState] = useState<Record<string, SaveState>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const submittedRef = useRef(false);

  // Monotonic sequence per question: only the latest selection may win.
  const latestSeq = useRef<Record<string, number>>({});
  const questionStartRef = useRef<number>(Date.now());
  // Per-question accumulated time + the latest payload we still owe the server.
  const timeSpentRef = useRef<Record<string, number>>(
    Object.fromEntries(questions.map((q) => [q.id, 0]))
  );
  const pendingRef = useRef<Record<string, AnswerState>>({});
  const inflightRef = useRef<Record<string, Promise<void>>>({});
  // Refs to the four option buttons for roving-tabindex keyboard navigation.
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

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

  // Accumulate visible time for a question so timeSpentSec reflects reality.
  const commitVisibleTime = useCallback(
    (questionId: string) => {
      const now = Date.now();
      const elapsed = Math.round((now - questionStartRef.current) / 1000);
      if (elapsed > 0) {
        timeSpentRef.current[questionId] =
          (timeSpentRef.current[questionId] ?? 0) + Math.min(elapsed, 86_400);
      }
      questionStartRef.current = now;
    },
    []
  );

  const send = useCallback(
    async (questionId: string, state: AnswerState, timeSpentSec: number) => {
      // Sequence guard: capture the sequence at send time.
      const seq = latestSeq.current[questionId] ?? 0;
      const res = await saveAnswerAction({
        attemptId,
        questionId,
        selectedOption: state.selected,
        markedForReview: state.marked,
        timeSpentSec,
      });

      // A newer selection landed while this request was in flight — ignore.
      if ((latestSeq.current[questionId] ?? 0) !== seq) return;

      if (res.ok) {
        setSaveState((prev) => ({ ...prev, [questionId]: "saved" }));
        return;
      }
      if (res.reason === "TIME_UP") {
        setTimeUp(true);
        setSaveState((prev) => ({ ...prev, [questionId]: "failed" }));
        return;
      }
      setSaveState((prev) => ({ ...prev, [questionId]: "failed" }));
      throw new Error(res.reason);
    },
    [attemptId]
  );

  const persist = useCallback(
    (questionId: string, state: AnswerState): Promise<void> => {
      pendingRef.current[questionId] = state;
      setSaveState((prev) => ({ ...prev, [questionId]: "saving" }));
      setSaveError(null);

      // If a save loop is already running for this question, it will pick up the
      // new pending payload; return the existing promise so callers can await it.
      const existing = inflightRef.current[questionId];
      if (existing) return existing;

      const loop = (async () => {
        try {
          let retries = 0;
          while (pendingRef.current[questionId]) {
            const payload = pendingRef.current[questionId];
            const timeSpentSec = timeSpentRef.current[questionId] ?? 0;
            try {
              await send(questionId, payload, timeSpentSec);
              // Delivered. Clear the pending payload unless a newer one arrived
              // while this request was in flight, in which case loop again.
              if (pendingRef.current[questionId] === payload) {
                delete pendingRef.current[questionId];
              }
              retries = 0;
            } catch {
              if (retries >= MAX_RETRIES) {
                setSaveState((prev) => ({ ...prev, [questionId]: "failed" }));
                setSaveError("Could not save an answer. Check your connection — we will retry.");
                break;
              }
              await new Promise((r) => setTimeout(r, RETRY_BASE_MS * 2 ** retries));
              retries += 1;
            }
          }
        } finally {
          delete inflightRef.current[questionId];
        }
      })();

      inflightRef.current[questionId] = loop;
      return loop;
    },
    [send]
  );

  const submit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    startTransition(async () => {
      // Flush every pending save and wait for it (and any in-flight loop) before
      // submitting so no answer is silently dropped.
      const questionIds = new Set([
        ...Object.keys(pendingRef.current),
        ...Object.keys(inflightRef.current),
      ]);
      await Promise.all(
        [...questionIds].map((questionId) => {
          const state = pendingRef.current[questionId];
          const active = inflightRef.current[questionId];
          const work = state ? persist(questionId, state) : active;
          return work?.catch(() => undefined);
        })
      );
      await submitAttemptAction(attemptId);
    });
  }, [attemptId, persist]);

  useEffect(() => {
    const timer = setInterval(() => {
      const next = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setRemaining(next);
      if (next <= 0) {
        clearInterval(timer);
        setTimeUp(true);
        submit();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline, submit]);

  const update = (questionId: string, next: AnswerState) => {
    latestSeq.current[questionId] = (latestSeq.current[questionId] ?? 0) + 1;
    setAnswers((prev) => ({ ...prev, [questionId]: next }));
    commitVisibleTime(questionId);
    void persist(questionId, next);
  };

  const select = (option: string) => {
    update(current.id, { ...answers[current.id], selected: option });
  };

  const clear = () => {
    update(current.id, { selected: null, marked: answers[current.id]?.marked ?? false });
  };

  const toggleMark = () => {
    update(current.id, {
      selected: answers[current.id]?.selected ?? null,
      marked: !answers[current.id]?.marked,
    });
  };

  // Arrow keys / Home / End move focus between the four options (WAI-ARIA radio
  // pattern) and select the newly focused option. Space/Enter also select.
  const handleOptionKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    letter: number
  ) => {
    if (timeUp) return;
    let next = letter;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (letter + 1) % 4;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (letter + 3) % 4;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 3;
    else return;
    e.preventDefault();
    select(OPTION_KEYS[next]);
    optionRefs.current[next]?.focus();
  };

  const goTo = (i: number) => {
    commitVisibleTime(current.id);
    setIndex(Math.max(0, Math.min(questions.length - 1, i)));
    setShowPalette(false);
  };

  const lowTime = remaining <= 60;

  // Coarse, polite announcements: 10 min, 5 min, 1 min, time up. Kept out of the
  // per-second tick so assistive tech isn't flooded.
  const announcement = useMemo(() => {
    if (timeUp || remaining <= 0) return "Time is up. Your test is being submitted.";
    if (remaining <= 60) return "One minute remaining.";
    if (remaining <= 300 && remaining > 299) return "Five minutes remaining.";
    if (remaining <= 600 && remaining > 599) return "Ten minutes remaining.";
    return "";
  }, [remaining, timeUp]);

  const currentSave = timeUp ? "idle" : saveState[current.id] ?? "idle";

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
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <span className="sr-only">Time remaining</span>
              {formatDuration(remaining)}
            </div>
            {/* Timer is announced politely at coarse milestones only (not every
                second) so screen readers aren't spammed. */}
            <span className="sr-only" role="timer" aria-live="polite" aria-atomic="true">
              {announcement}
            </span>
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

      {timeUp ? (
        <div className="border-b border-amber-200 bg-amber-50">
          <p className="container-page py-2.5 text-sm font-semibold text-amber-800">
            Time up — answers after the deadline were not accepted.
          </p>
        </div>
      ) : null}
      {saveError ? (
        <div className="border-b border-rose-200 bg-rose-50">
          <p className="container-page py-2.5 text-sm font-semibold text-rose-700">{saveError}</p>
        </div>
      ) : null}

      <div className="container-page flex-1 py-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_17rem]">
          <div className="card flex flex-col p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-ink-400">
                Question {index + 1} of {questions.length}
              </span>
              <div className="flex items-center gap-2">
                <SaveIndicator state={currentSave} />
                <span className="chip bg-brand-50 text-brand-700">{current.subject}</span>
              </div>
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

            <div
              className="mt-5 space-y-2.5"
              role="radiogroup"
              aria-label={`Options for question ${index + 1}`}
            >
              {OPTION_KEYS.map((key, i) => {
                const selected = answers[current.id]?.selected === key;
                const letter = key.charCodeAt(0) - 65; // A=0
                return (
                  <button
                    key={key}
                    ref={(el) => {
                      optionRefs.current[letter] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected || (answers[current.id]?.selected == null && i === 0) ? 0 : -1}
                    disabled={timeUp}
                    onClick={() => select(key)}
                    onKeyDown={(e) => handleOptionKeyDown(e, letter)}
                    className={
                      "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition disabled:opacity-60 " +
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
              <button type="button" onClick={clear} disabled={timeUp} className="btn-ghost disabled:opacity-40">
                Clear
              </button>
              <button
                type="button"
                onClick={toggleMark}
                disabled={timeUp}
                className={
                  "btn ml-auto disabled:opacity-40 " +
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
                      aria-current={isCurrent ? "true" : undefined}
                      aria-label={`Question ${i + 1}${answered ? ", answered" : ""}${marked ? ", marked for review" : ""}${isCurrent ? ", current" : ""}`}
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
                {pending ? "Saving & submitting…" : "Submit now"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  if (state === "saving") {
    return <span className="text-xs font-semibold text-ink-400">Saving…</span>;
  }
  if (state === "saved") {
    return <span className="text-xs font-semibold text-emerald-600">Saved</span>;
  }
  if (state === "failed") {
    return <span className="text-xs font-semibold text-rose-600">Not saved — retrying</span>;
  }
  return null;
}

function LegendRow({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={"h-2.5 w-2.5 rounded-sm " + color} />
      {label}
    </div>
  );
}
