"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Lang } from "@/lib/i18n";
import { t, type UiKey } from "@/lib/ui-strings";

const REASONS: Array<{ code: string; label: UiKey }> = [
  { code: "WRONG_ANSWER", label: "report.reasonWrong" },
  { code: "AMBIGUOUS", label: "report.reasonAmbiguous" },
  { code: "TYPO", label: "report.reasonTypo" },
  { code: "OUT_OF_SYLLABUS", label: "report.reasonOut" },
  { code: "OTHER", label: "report.reasonOther" },
];

/**
 * Report a problem with a question. Three distinct reporters hide the question server-side, so this
 * button is the candidate-facing half of the accuracy policy — no mail needed.
 */
export function ReportQuestionButton({ questionId, lang }: { questionId: string; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("WRONG_ANSWER");
  const [detail, setDetail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit() {
    setState("sending");
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ questionId, reason, detail: detail.trim() || undefined }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className="text-xs font-medium text-emerald-700" {...(lang === "bn" ? { lang: "bn" } : {})}>
        {t(lang, "report.sent")}
      </p>
    );
  }

  return (
    <div className="text-sm">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-ink-400 hover:bg-ink-50 hover:text-rose-600",
          lang === "bn" && "bn"
        )}
        lang={lang}
      >
        <span aria-hidden="true">⚑</span>
        {open ? t(lang, "report.cancel") : t(lang, "report.trigger")}
      </button>

      {open ? (
        <div className="mt-2 max-w-md rounded-xl border border-ink-200 bg-white p-3" lang={lang}>
          <p className={cn("text-xs font-bold text-ink-700", lang === "bn" && "bn")}>
            {t(lang, "report.heading")}
          </p>
          <div className="mt-2 space-y-1">
            {REASONS.map((r) => (
              <label key={r.code} className="flex items-center gap-2 text-xs text-ink-600">
                <input
                  type="radio"
                  name={`reason-${questionId}`}
                  value={r.code}
                  checked={reason === r.code}
                  onChange={() => setReason(r.code)}
                />
                <span className={lang === "bn" ? "bn" : undefined}>{t(lang, r.label)}</span>
              </label>
            ))}
          </div>
          <textarea
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            rows={2}
            maxLength={500}
            placeholder={t(lang, "report.detailPlaceholder")}
            className={cn("input mt-2 w-full text-xs", lang === "bn" && "bn")}
            lang={lang}
          />
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={submit}
              disabled={state === "sending"}
              className="btn-primary px-3 py-1.5 text-xs disabled:opacity-60"
              lang={lang}
            >
              {state === "sending" ? t(lang, "report.sending") : t(lang, "report.submit")}
            </button>
            {state === "error" ? (
              <span className="text-xs text-rose-600" lang={lang}>
                {t(lang, "report.error")}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
