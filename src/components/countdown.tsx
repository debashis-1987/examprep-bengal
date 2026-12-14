"use client";

import { useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { tf, t } from "@/lib/ui-strings";

function format(ms: number, lang: Lang) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (days > 0) {
    return [
      tf(lang, "countdown.days", { count: days }),
      tf(lang, "countdown.hours", { count: hours }),
      tf(lang, "countdown.minutes", { count: minutes }),
    ].join(" ");
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Counts down to `targetIso`. Renders a stable placeholder until mounted so
 * server and client markup match, then ticks every second.
 */
export function Countdown({ targetIso, lang = "en" }: { targetIso: string; lang?: Lang }) {
  const target = new Date(targetIso).getTime();
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setRemaining(target - Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  return (
    <span className="tabular-nums" aria-live="polite">
      {remaining === null
        ? "—"
        : remaining <= 0
          ? t(lang, "countdown.closed")
          : format(remaining, lang)}
    </span>
  );
}
