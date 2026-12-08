"use client";

import { useState, useTransition } from "react";
import { toggleBookmarkAction } from "@/app/actions/tests";
import { DEFAULT_LANG, textLangProps, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { t } from "@/lib/ui-strings";

export function BookmarkButton({
  questionId,
  initial,
  lang = DEFAULT_LANG,
}: {
  questionId: string;
  initial: boolean;
  /** Language of the button label (the question text has its own). */
  lang?: Lang;
}) {
  const [bookmarked, setBookmarked] = useState(initial);
  const [pending, startTransition] = useTransition();
  const U = textLangProps(lang);

  return (
    <button
      type="button"
      disabled={pending}
      lang={lang}
      onClick={() =>
        startTransition(async () => {
          const res = await toggleBookmarkAction(questionId);
          if (res && typeof res.bookmarked === "boolean") {
            setBookmarked(res.bookmarked);
          }
        })
      }
      aria-pressed={bookmarked}
      className={
        cn(
          "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
          U.className,
          bookmarked
            ? "bg-brand-50 text-brand-700 hover:bg-brand-100"
            : "text-ink-500 hover:bg-ink-100 hover:text-ink-800"
        )
      }
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill={bookmarked ? "currentColor" : "none"}>
        <path
          d="M6 4h12v16l-6-4-6 4V4Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
      {bookmarked ? t(lang, "bookmark.saved") : t(lang, "bookmark.add")}
    </button>
  );
}
