"use client";

import { useTransition } from "react";
import { startAttemptAction } from "@/app/actions/tests";
import { cn } from "@/lib/utils";
import { textLangProps, type Lang } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

/**
 * `lang` comes from the server page — client components never read the
 * `ep_lang` cookie themselves.
 */
export function StartTestButton({ testId, lang }: { testId: string; lang: Lang }) {
  const [pending, startTransition] = useTransition();
  const L = textLangProps(lang);

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => void startAttemptAction(testId))}
      {...L}
      className={cn(L.className, "btn-primary w-full sm:w-auto")}
    >
      {pending ? t(lang, "examDetail.starting") : t(lang, "examDetail.startTest")}
    </button>
  );
}
