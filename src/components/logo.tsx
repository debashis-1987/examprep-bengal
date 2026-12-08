import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 3 2.5 7.5 12 12l9.5-4.5L12 3Z"
            fill="currentColor"
            opacity="0.95"
          />
          <path
            d="M6 9.7v4.6c0 1.6 2.7 3 6 3s6-1.4 6-3V9.7"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path d="M20.5 8.2v4.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-[15px] font-extrabold tracking-tight",
            light ? "text-white" : "text-ink-900"
          )}
        >
          ExamPrep
          <span className="text-brand-600"> Bengal</span>
        </span>
        <span
          className={cn(
            "mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em]",
            light ? "text-white/60" : "text-ink-400"
          )}
        >
          WBSSC · Railway · IBPS
        </span>
      </span>
    </Link>
  );
}
