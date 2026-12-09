"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { saveAnswerAction, submitAttemptAction } from "@/app/actions/tests";
import { cn, formatDuration } from "@/lib/utils";
import { OPTION_KEYS, type OptionKey } from "@/lib/scoring";
import { textLangProps, type Lang } from "@/lib/i18n";
import { t, tf } from "@/lib/ui-strings";

type Question = {
  textLang: "en" | "bn";
  id: string;
  stem: string;
  imageUrl: string | null;
  options: Record<OptionKey, string>;
  subject: string;
  /** The same question in the other language, when a real row exists (a bilingual paper). */
  alt: { lang: "en" | "bn"; stem: string; options: Record<OptionKey, string> } | null;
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
  /** Interface language at page load. The in-test switch changes it locally. */
  lang: Lang;
}) {
  // Interface language only. The question paper comes from `questions` and is
  // never re-resolved here — switching the chrome must not touch the paper, the
  // timer or the answers.
  const [uiLang, setUiLang] = useState<Lang>(lang);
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
  // Bilingual paper: the RRB exam prints both languages, so a candidate can ask to see both.
  const [showOther, setShowOther] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [pending, startTransition] = useTransition();
  const [timeUp, setTimeUp] = useState(false);
  const [saveState, setSaveState] = useState<Record<string, SaveState>>({});
  const [saveError, setSaveError] = useState(false);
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

  const UI = textLangProps(uiLang);
  const cls = (base: string) => cn(UI.className, base);

  /**
   * Switch the interface language in place. Deliberately a plain fetch to a
   * route handler instead of the `setLangAction` server action: an action
   * re-renders the route, which would re-resolve the question text from the new
   * cookie. This writes the same `ep_lang` cookie, so the choice survives a
   * refresh, without touching component state.
   */
  const switchLang = useCallback((next: Lang) => {
    setUiLang(next);
    if (typeof document !== "undefined") document.documentElement.lang = next;
    void fetch("/api/lang", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lang: next }),
      keepalive: true,
    }).catch(() => undefined);
  }, []);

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
      setSaveError(false);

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
                setSaveError(true);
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
    if (timeUp || remaining <= 0) return t(uiLang, "runner.announceTimeUp");
    if (remaining <= 60) return t(uiLang, "runner.announceOneMinute");
    if (remaining <= 300 && remaining > 299) return t(uiLang, "runner.announceFiveMinutes");
    if (remaining <= 600 && remaining > 599) return t(uiLang, "runner.announceTenMinutes");
    return "";
  }, [remaining, timeUp, uiLang]);

  const currentSave = timeUp ? "idle" : saveState[current.id] ?? "idle";

  return (
    <div className="flex min-h-screen flex-col pb-24 lg:pb-0">
      <header className="sticky top-0 z-30 border-b border-ink-200 bg-white">
        <div className="container-page flex h-16 items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink-900">{title}</p>
            <p {...UI} className={cls("text-xs text-ink-400")}>
              {tf(uiLang, "runner.examMeta", { exam: examName, count: stats.total })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div
              className={
                "flex items-center gap-2 rounded-xl px-3 py-2 font-mono text-base font-bold tabular-nums " +
                (lowTime ? "bg-rose-50 text-rose-600" : "bg-ink-100 text-ink-800")
              }
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <span {...UI} className={cls("sr-only")}>
                {t(uiLang, "runner.timeRemaining")}
              </span>
              {formatDuration(remaining)}
            </div>
            {/* Interface-language switch. Chrome only: the paper, the timer and
                the answers are untouched, and the choice is kept in `ep_lang`. */}
            <div
              className="flex items-center rounded-lg border border-ink-200 p-0.5"
              role="group"
              aria-label={t(uiLang, "runner.langToggle")}
              title={t(uiLang, "runner.langHint")}
            >
              {(["en", "bn"] as const).map((target) => (
                <button
                  key={target}
                  type="button"
                  lang={target}
                  aria-pressed={uiLang === target}
                  onClick={() => switchLang(target)}
                  className={
                    "rounded-md px-2 py-1 text-xs font-semibold transition " +
                    (target === "bn" ? "bn " : "") +
                    (uiLang === target
                      ? "bg-brand-600 text-white"
                      : "text-ink-500 hover:bg-ink-100 hover:text-ink-800")
                  }
                >
                  {target === "en" ? "EN" : "বাং"}
                </button>
              ))}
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
              {t(uiLang, "runner.submitTest")}
            </button>
            <button
              type="button"
              onClick={() => setShowPalette((v) => !v)}
              className="btn-secondary lg:hidden"
            >
              {showPalette ? t(uiLang, "runner.close") : t(uiLang, "runner.palette")}
            </button>
          </div>
        </div>
      </header>

      {timeUp ? (
        <div className="border-b border-amber-200 bg-amber-50">
          <p {...UI} className={cls("container-page py-2.5 text-sm font-semibold text-amber-800")}>
            {t(uiLang, "runner.timeUpBanner")}
          </p>
        </div>
      ) : null}
      {saveError ? (
        <div className="border-b border-rose-200 bg-rose-50">
          <p {...UI} className={cls("container-page py-2.5 text-sm font-semibold text-rose-700")}>
            {t(uiLang, "runner.saveError")}
          </p>
        </div>
      ) : null}

      <div className="container-page flex-1 py-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_17rem]">
          <div className="card flex flex-col p-4 sm:p-8">
            <div className="flex items-center justify-between">
              <span {...UI} className={cls("text-sm font-semibold text-ink-400")}>
                {tf(uiLang, "runner.questionOf", {
                  current: index + 1,
                  total: questions.length,
                })}
              </span>
              <div className="flex items-center gap-2">
                <SaveIndicator state={currentSave} lang={uiLang} />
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

            {current.alt ? (
              <label className="mt-3 inline-flex items-center gap-2 rounded-lg bg-ink-50 px-2.5 py-1.5 text-[11px] font-medium text-ink-600">
                <input
                  type="checkbox"
                  checked={showOther}
                  onChange={(e) => setShowOther(e.target.checked)}
                  className="h-3.5 w-3.5"
                />
                {t(uiLang, "runner.showOtherLanguage")}
              </label>
            ) : null}

            {showOther && current.alt ? (
              <div className="mt-3 rounded-xl border border-ink-100 bg-ink-50/60 p-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-ink-400">
                  {current.alt.lang === "bn" ? "বাংলা" : "English"}
                </p>
                <p
                  lang={current.alt.lang}
                  className={
                    "text-[14px] font-medium leading-relaxed text-ink-700" +
                    (current.alt.lang === "bn" ? " bn" : "")
                  }
                >
                  {current.alt.stem}
                </p>
                <ul className="mt-2 space-y-1">
                  {OPTION_KEYS.map((key) => (
                    <li
                      key={key}
                      lang={current.alt!.lang}
                      className={
                        "text-[13px] leading-snug text-ink-600" +
                        (current.alt!.lang === "bn" ? " bn" : "")
                      }
                    >
                      <span className="font-semibold text-ink-500">{key}.</span> {current.alt!.options[key]}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {current.imageUrl ? (
              // Space is reserved with a min-height so the options do not jump when the image
              // arrives (the true fix is storing width/height at upload, which needs a column).
              <div className="mt-4 flex min-h-[9rem] items-center justify-center rounded-xl border border-ink-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={current.imageUrl}
                  alt={t(uiLang, "runner.questionFigure")}
                  loading="lazy"
                  decoding="async"
                  className="max-h-72 w-auto max-w-full object-contain"
                />
              </div>
            ) : null}

            <div
              className="mt-5 space-y-2.5"
              role="radiogroup"
              aria-label={tf(uiLang, "runner.optionsFor", { current: index + 1 })}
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
                    <span
                      lang={current.textLang}
                      className={
                        current.textLang === "bn"
                          ? "bn text-[15px] leading-relaxed"
                          : "text-sm leading-relaxed"
                      }
                    >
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
                {t(uiLang, "runner.previous")}
              </button>
              <button
                type="button"
                onClick={() => goTo(index + 1)}
                disabled={index === questions.length - 1}
                className="btn-primary disabled:opacity-40"
              >
                {t(uiLang, "runner.saveNext")}
              </button>
              <button type="button" onClick={clear} disabled={timeUp} className="btn-ghost disabled:opacity-40">
                {t(uiLang, "runner.clear")}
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
                {answers[current.id]?.marked
                  ? t(uiLang, "runner.marked")
                  : t(uiLang, "runner.markForReview")}
              </button>
            </div>
          </div>

          {showPalette ? (
            <div
              className="fixed inset-0 z-30 bg-ink-900/40 lg:hidden"
              aria-hidden="true"
              onClick={() => setShowPalette(false)}
            />
          ) : null}
          <aside
            className={
              (showPalette
                ? "fixed inset-x-0 bottom-0 z-40 max-h-[75vh] overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl"
                : "hidden") + " lg:static lg:max-h-none lg:overflow-visible lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none lg:block"
            }
          >
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h3 {...UI} className={cls("text-sm font-bold text-ink-900")}>
                  {t(uiLang, "runner.questionPalette")}
                </h3>
                <span {...UI} className={cls("text-xs font-semibold text-ink-400")}>
                  {tf(uiLang, "runner.answeredOf", {
                    answered: stats.answered,
                    total: stats.total,
                  })}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2">
                {questions.map((q, i) => {
                  const a = answers[q.id];
                  const isCurrent = i === index;
                  const answered = Boolean(a?.selected);
                  const marked = a?.marked;
                  let tone =
                    "border-ink-200 bg-white text-ink-500 hover:border-ink-300";
                  if (answered) tone = "border-emerald-300 bg-emerald-50 text-emerald-700";
                  if (marked) tone = "border-amber-300 bg-amber-50 text-amber-700";
                  const ariaParts = [
                    tf(uiLang, "runner.paletteAria", { number: i + 1 }),
                    answered ? t(uiLang, "runner.ariaAnswered") : "",
                    marked ? t(uiLang, "runner.ariaMarked") : "",
                    isCurrent ? t(uiLang, "runner.ariaCurrent") : "",
                  ].filter(Boolean);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => goTo(i)}
                      aria-current={isCurrent ? "true" : undefined}
                      aria-label={ariaParts.join(", ")}
                      className={
                        "relative grid h-11 w-11 place-items-center rounded-lg border text-xs font-bold transition " +
                        tone +
                        (isCurrent ? " ring-2 ring-brand-400 ring-offset-1" : "")
                      }
                    >
                      {i + 1}
                      {answered && marked ? (
                        <span
                          aria-hidden="true"
                          className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 space-y-2 border-t border-ink-100 pt-4 text-xs text-ink-500">
                <LegendRow
                  color="bg-emerald-400"
                  label={tf(uiLang, "runner.legendAnswered", { count: stats.answered })}
                  lang={uiLang}
                />
                <LegendRow
                  color="bg-amber-400"
                  label={tf(uiLang, "runner.legendMarked", { count: stats.marked })}
                  lang={uiLang}
                />
                <LegendRow
                  color="bg-ink-200"
                  label={tf(uiLang, "runner.legendNotAnswered", {
                    count: stats.total - stats.answered,
                  })}
                  lang={uiLang}
                />
              </div>

              <div {...UI} className={cls("mt-5 rounded-xl bg-ink-50 px-3.5 py-3 text-xs text-ink-500")}>
                {tf(uiLang, "runner.marking", {
                  marks: marksPerQuestion,
                  negative: negativeMarking,
                })}
              </div>

              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="btn-primary mt-4 w-full"
              >
                {t(uiLang, "runner.submitTest")}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowPalette(false);
                setConfirmSubmit(true);
              }}
              className="btn-primary mt-4 w-full lg:hidden"
            >
              {t(uiLang, "runner.submitTest")}
            </button>
          </aside>
        </div>
      </div>

      {/* Visible five-minute warning: colour alone (and the screen-reader text) is not enough. */}
      {!timeUp && remaining > 0 && remaining <= 300 ? (
        <div
          role="status"
          aria-live="polite"
          {...UI}
          className={cls(
            "fixed inset-x-3 top-3 z-40 rounded-xl bg-amber-500 px-4 py-2.5 text-center text-sm font-bold text-white shadow-lg lg:hidden"
          )}
        >
          {t(uiLang, "runner.fiveMinuteWarning")}
        </div>
      ) : null}

      {/* Phone action bar: at 360px the header cannot hold the timer, the toggle and submit, and the
          in-card controls are a scroll away from the question being read. */}
      <div
        className={
          "fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-ink-200 bg-white/95 px-3 py-2.5 backdrop-blur lg:hidden" +
          (showPalette ? " hidden" : "")
        }
      >
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
          className="btn-secondary flex-1 disabled:opacity-40"
        >
          {t(uiLang, "runner.previous")}
        </button>
        <button
          type="button"
          onClick={() => goTo(index + 1)}
          disabled={index >= questions.length - 1}
          className="btn-primary flex-1 disabled:opacity-40"
        >
          {t(uiLang, "runner.next")}
        </button>
        <button
          type="button"
          onClick={() => setShowPalette((v) => !v)}
          className="btn-secondary flex-1"
        >
          {t(uiLang, "runner.palette")}
        </button>
      </div>

      {confirmSubmit ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lift">
            <h3 {...UI} className={cls("text-lg font-extrabold text-ink-900")}>
              {t(uiLang, "runner.submitTitle")}
            </h3>
            {stats.answered === 0 ? (
              <p
                {...UI}
                className={cls(
                  "mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium leading-relaxed text-amber-900"
                )}
              >
                {t(uiLang, "runner.submitNone")}
              </p>
            ) : null}
            <p {...UI} className={cls("mt-2 text-sm leading-relaxed text-ink-500")}>
              {tf(uiLang, "runner.submitBody", {
                answered: stats.answered,
                total: stats.total,
              })}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-ink-50 p-3 text-center text-xs">
              <div>
                <p className="text-base font-bold text-emerald-600">{stats.answered}</p>
                <p {...UI} className={cls("text-ink-400")}>
                  {t(uiLang, "runner.dialogAnswered")}
                </p>
              </div>
              <div>
                <p className="text-base font-bold text-amber-600">{stats.marked}</p>
                <p {...UI} className={cls("text-ink-400")}>
                  {t(uiLang, "runner.dialogMarked")}
                </p>
              </div>
              <div>
                <p className="text-base font-bold text-ink-600">{stats.total - stats.answered}</p>
                <p {...UI} className={cls("text-ink-400")}>
                  {t(uiLang, "runner.dialogSkipped")}
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmSubmit(false)} className="btn-secondary">
                {t(uiLang, "runner.keepGoing")}
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={pending}
                className="btn-primary"
              >
                {pending ? t(uiLang, "runner.submitting") : t(uiLang, "runner.submitNow")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SaveIndicator({ state, lang }: { state: SaveState; lang: Lang }) {
  const U = textLangProps(lang);
  if (state === "saving") {
    return (
      <span {...U} className={cn(U.className, "text-xs font-semibold text-ink-400")}>
        {t(lang, "runner.saving")}
      </span>
    );
  }
  if (state === "saved") {
    return (
      <span {...U} className={cn(U.className, "text-xs font-semibold text-emerald-600")}>
        {t(lang, "runner.saved")}
      </span>
    );
  }
  if (state === "failed") {
    return (
      <span {...U} className={cn(U.className, "text-xs font-semibold text-rose-600")}>
        {t(lang, "runner.notSaved")}
      </span>
    );
  }
  return null;
}

function LegendRow({ color, label, lang }: { color: string; label: string; lang: Lang }) {
  const U = textLangProps(lang);
  return (
    <div className="flex items-center gap-2">
      <span className={"h-2.5 w-2.5 rounded-sm " + color} />
      <span {...U} className={U.className}>
        {label}
      </span>
    </div>
  );
}
