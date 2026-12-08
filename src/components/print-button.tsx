"use client";

import type { Lang } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

/**
 * Print / save-as-PDF button.
 *
 * Why not a server-side PDF renderer: Bengali needs real script shaping (conjuncts, reordering).
 * Server libraries either ship without HarfBuzz (pdf-lib draws broken Bengali) or need Chromium /
 * Pango in the image (hundreds of MB). The browser already shapes Bengali correctly, and its print
 * engine writes a real PDF — so this button plus the `@media print` rules in globals.css give a
 * correct document today, with no new dependency and no font embedding to get wrong.
 */
export function PrintButton({ lang, className = "" }: { lang: Lang; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      lang={lang}
      className={`no-print inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50 ${className}`}
    >
      <span aria-hidden="true">⎙</span>
      {t(lang, "common.print")}
    </button>
  );
}
