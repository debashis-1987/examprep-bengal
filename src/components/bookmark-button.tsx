"use client";

import { useState, useTransition } from "react";
import { toggleBookmarkAction } from "@/app/actions/tests";

export function BookmarkButton({
  questionId,
  initial,
}: {
  questionId: string;
  initial: boolean;
}) {
  const [bookmarked, setBookmarked] = useState(initial);
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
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
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition " +
        (bookmarked
          ? "bg-brand-50 text-brand-700 hover:bg-brand-100"
          : "text-ink-500 hover:bg-ink-100 hover:text-ink-800")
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
      {bookmarked ? "Bookmarked" : "Bookmark"}
    </button>
  );
}
