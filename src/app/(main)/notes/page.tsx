import Link from "next/link";
import { getNotesPage } from "@/lib/queries";
import { Badge, EmptyState, SectionHeading } from "@/components/ui";
import { getLang } from "@/lib/lang";
import { textLangProps } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { t, tf } from "@/lib/ui-strings";

export async function generateMetadata() {
  return { title: t(getLang(), "notes.title") };
}

export default async function NotesPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  const page = Math.max(1, Number.parseInt(searchParams.page ?? "1", 10) || 1);
  const { notes, total, pageCount } = await getNotesPage(page);
  const lang = getLang();
  const L = textLangProps(lang);

  const buildPageHref = (target: number) => {
    const params = new URLSearchParams();
    if (target > 1) params.set("page", String(target));
    const s = params.toString();
    return s ? `/notes?${s}` : "/notes";
  };

  return (
    <div className="container-page py-12">
      <SectionHeading
        lang={lang}
        eyebrow={t(lang, "notes.eyebrow")}
        title={t(lang, "notes.title")}
        description={t(lang, "notes.description")}
      />

      <div className="mt-9">
        {notes.length === 0 ? (
          <EmptyState
            lang={lang}
            title={t(lang, "notes.emptyTitle")}
            description={t(lang, "notes.emptyBody")}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => {
              const bnTitle = lang === "bn" && !!note.titleBn;
              const bnSummary = lang === "bn" && !!note.summaryBn;
              return (
                <Link
                  key={note.id}
                  href={`/notes/${note.slug}`}
                  className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <div className="flex items-center justify-between">
                    <Badge tone="brand">{note.exam.shortName}</Badge>
                    <span {...L} className={cn(L.className, "text-[11px] font-medium text-ink-400")}>
                      {note.subject?.name ?? t(lang, "examDetail.general")} ·{" "}
                      {tf(lang, "notes.minRead", { count: note.readMinutes })}
                    </span>
                  </div>
                  <h3
                    lang={bnTitle ? "bn" : "en"}
                    className={cn(
                      "mt-3 text-[15px] font-bold leading-snug text-ink-900 group-hover:text-brand-700",
                      bnTitle && "bn"
                    )}
                  >
                    {bnTitle ? note.titleBn : note.title}
                  </h3>
                  <p
                    lang={bnSummary ? "bn" : "en"}
                    className={cn(
                      "mt-1.5 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-500",
                      bnSummary && "bn"
                    )}
                  >
                    {bnSummary ? note.summaryBn : note.summary}
                  </p>
                  <span {...L} className={cn(L.className, "mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-600")}>
                    {t(lang, "notes.readNote")}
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

      {pageCount > 1 ? (
        <nav
          className="mt-8 flex items-center justify-between text-sm"
          aria-label={t(lang, "notes.pagination")}
        >
          <span {...L} className={cn(L.className, "text-ink-400")}>
            {tf(lang, "notes.pageOf", { page, pageCount })} ·{" "}
            {tf(lang, total === 1 ? "notes.countOne" : "exam.notesShort", { count: total })}
          </span>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={buildPageHref(page - 1)} {...L} className={cn(L.className, "btn-secondary")}>
                {t(lang, "mock.previous")}
              </Link>
            ) : null}
            {page < pageCount ? (
              <Link href={buildPageHref(page + 1)} {...L} className={cn(L.className, "btn-secondary")}>
                {t(lang, "notes.next")}
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
