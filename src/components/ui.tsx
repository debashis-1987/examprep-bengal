import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { textLangProps, type Lang } from "@/lib/i18n";

export function Badge({
  children,
  tone = "ink",
  className,
}: {
  children: ReactNode;
  tone?: "ink" | "brand" | "emerald" | "amber" | "rose" | "sky";
  className?: string;
}) {
  const tones: Record<string, string> = {
    ink: "bg-ink-100 text-ink-600",
    brand: "bg-brand-50 text-brand-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
    sky: "bg-sky-50 text-sky-700",
  };
  return <span className={cn("chip", tones[tone], className)}>{children}</span>;
}

export function Stat({
  label,
  value,
  hint,
  lang,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  /** When set, the labels are marked with that language (and the Bengali font). */
  lang?: Lang;
}) {
  const L: { lang?: Lang; className?: string } = lang ? textLangProps(lang) : {};
  return (
    <div className="card px-5 py-4">
      <p
        {...L}
        className={cn(
          L.className,
          "text-xs font-medium text-ink-400",
          // Bengali has no letter case, and wide tracking breaks conjuncts.
          lang === "bn" ? undefined : "uppercase tracking-wide"
        )}
      >
        {label}
      </p>
      <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900">
        {value}
      </p>
      {hint ? (
        <p {...L} className={cn(L.className, "mt-0.5 text-xs text-ink-400")}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  lang,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  /** When set, the message is marked with that language (and the Bengali font). */
  lang?: Lang;
}) {
  const L: { lang?: Lang; className?: string } = lang ? textLangProps(lang) : {};
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-ink-100 text-ink-400">
        {icon ?? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 7h16M4 12h16M4 17h10"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
      <h3 {...L} className={cn(L.className, "text-base font-bold text-ink-900")}>{title}</h3>
      {description ? (
        <p {...L} className={cn(L.className, "mt-1 max-w-sm text-sm text-ink-500")}>
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ProgressBar({ value, tone = "brand" }: { value: number; tone?: string }) {
  const tones: Record<string, string> = {
    brand: "bg-brand-500",
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
    rose: "bg-rose-500",
  };
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-ink-100">
      <div
        className={cn("h-full rounded-full transition-all", tones[tone] ?? tones.brand)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  lang,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  /** When set, the heading text is marked with that language (and the Bengali font). */
  lang?: Lang;
}) {
  const L: { lang?: Lang; className?: string } = lang ? textLangProps(lang) : {};
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow ? (
        <p
          {...L}
          className={cn(
            L.className,
            "mb-2 text-xs font-bold text-brand-600",
            // Bengali has no letter case, and wide tracking breaks conjuncts.
            lang === "bn" ? undefined : "uppercase tracking-[0.16em]"
          )}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2 {...L} className={cn(L.className, "text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl")}>
        {title}
      </h2>
      {description ? (
        <p {...L} className={cn(L.className, "mt-2.5 text-[15px] leading-relaxed text-ink-500")}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
