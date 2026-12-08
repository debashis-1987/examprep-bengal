"use client";

import { useState } from "react";
import { DEFAULT_LANG, textLangProps, type Lang } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

export type CaQuestion = {
  id: string;
  stem: string;
  options: { key: string; text: string }[];
  correctOption: string;
  explanation: string;
  subject: string | null;
  /** Locale of the text row that produced stem/options/explanation. */
  textLang: "en" | "bn";
};

/** Five linked questions with click-to-reveal answers (not part of a scored test). */
export function CaQuestionList({
  questions,
  lang = DEFAULT_LANG,
}: {
  questions: CaQuestion[];
  /** Language of the surrounding chrome — never of the question text itself. */
  lang?: Lang;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const UI = textLangProps(lang);

  if (questions.length === 0) {
    return <p {...UI} className={"text-sm text-ink-500" + (UI.className ? ` ${UI.className}` : "")}>
      {t(lang, "ca.noLinked")}
    </p>;
  }

  return (
    <ol className="space-y-3">
      {questions.map((q, i) => {
        const revealed = open === q.id;
        return (
          <li key={q.id} className="rounded-xl border border-ink-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <p
                lang={q.textLang}
                className={`text-sm font-semibold leading-relaxed text-ink-900${q.textLang === "bn" ? " bn" : ""}`}
              >
                <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-md bg-ink-100 text-xs font-bold text-ink-500">
                  {i + 1}
                </span>
                {q.stem}
                {q.subject ? (
                  <span className="ml-2 align-middle text-[11px] font-medium text-ink-400">
                    {q.subject}
                  </span>
                ) : null}
              </p>
              <button
                type="button"
                onClick={() => setOpen(revealed ? null : q.id)}
                className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50"
                aria-expanded={revealed}
              >
                {revealed ? t(lang, "ca.hideAnswer") : t(lang, "ca.showAnswer")}
              </button>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.options.map((o) => {
                const isAnswer = revealed && o.key === q.correctOption;
                return (
                  <div
                    key={o.key}
                    className={
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm " +
                      (isAnswer
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "border-ink-200 text-ink-600")
                    }
                  >
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-current/30 text-[11px] font-bold">
                      {o.key}
                    </span>
                    <span lang={q.textLang} className={q.textLang === "bn" ? "flex-1 bn" : "flex-1"}>
                      {o.text}
                    </span>
                  </div>
                );
              })}
            </div>

            {revealed ? (
              <p
                lang={q.textLang}
                className={`mt-3 rounded-lg bg-ink-50 px-3 py-2 text-sm leading-relaxed text-ink-600${q.textLang === "bn" ? " bn" : ""}`}
              >
                <span lang={lang} className={"font-semibold text-ink-800" + (lang === "bn" ? " bn" : "")}>
                  {t(lang, "common.explanation")}:{" "}
                </span>
                {q.explanation}
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
