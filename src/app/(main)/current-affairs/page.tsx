import Link from "next/link";
import { getCaDigests, getCaMonths } from "@/lib/engagement-queries";
import { Badge, EmptyState, SectionHeading } from "@/components/ui";
import { cn, formatDate } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/ui-strings";
import { withCanonical } from "@/lib/seo";


export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const lang = await getLang();
  return withCanonical({
    title: t(lang, "meta.currentAffairs.title"),
    description: t(lang, "meta.currentAffairs.description"),
    alternates: { types: { "application/rss+xml": "/current-affairs/rss.xml" } },
  }, "/current-affairs");
}

export default async function CurrentAffairsPage({
  searchParams,
}: {
  searchParams: { month?: string };
}) {
  const month = searchParams.month;
  const lang = await getLang();
  const L = textLangProps(lang);
  const cls = (base: string) => cn(L.className, base);
  const [months, digests] = await Promise.all([getCaMonths(), getCaDigests(month)]);

  return (
    <div className="container-page py-10">
      <SectionHeading
        eyebrow={t(lang, "ca.eyebrow")}
        title={t(lang, "ca.title")}
        description={t(lang, "ca.description")}
        lang={lang}
      />

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Link
          href="/current-affairs"
          className={`chip ${!month ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"}`}
        >
          {t(lang, "ca.allMonths")}
        </Link>
        {months.map((m) => (
          <Link
            key={m.key}
            href={`/current-affairs?month=${m.key}`}
            className={`chip ${month === m.key ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"}`}
          >
            {m.label} · {m.count}
          </Link>
        ))}
        <Link
          href="/current-affairs/rss.xml"
          className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
        >
          <RssIcon /> {t(lang, "ca.rss")}
        </Link>
      </div>

      <div className="mt-8">
        {digests.length === 0 ? (
          <EmptyState
            title={t(lang, "ca.emptyTitle")}
            description={t(lang, "ca.emptyBody")}
            lang={lang}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {digests.map((d) => {
              const bnTitle = lang === "bn" && !!d.titleBn;
              const bnSummary = lang === "bn" && !!d.summaryBn;
              return (
              <Link
                key={d.id}
                href={`/current-affairs/${d.slug}`}
                className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
              >
                <div className="flex items-center justify-between">
                  <Badge tone="sky">{t(lang, "ca.badge")}</Badge>
                  <span className="text-[11px] font-medium text-ink-400">
                    {formatDate(d.publishedAt ?? d.updatedAt)}
                  </span>
                </div>
                <h3
                  lang={bnTitle ? "bn" : "en"}
                  className={`mt-3 text-[15px] font-bold leading-snug text-ink-900 group-hover:text-brand-700${bnTitle ? " bn" : ""}`}
                >
                  {bnTitle ? d.titleBn : d.title}
                </h3>
                <p
                  lang={bnSummary ? "bn" : "en"}
                  className={`mt-1.5 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-500${bnSummary ? " bn" : ""}`}
                >
                  {bnSummary ? d.summaryBn : d.summary}
                </p>
                <span {...L} className={cls("mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-600")}>
                  {t(lang, "ca.readDigest")}
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function RssIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
      <path
        d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8M5 18h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
