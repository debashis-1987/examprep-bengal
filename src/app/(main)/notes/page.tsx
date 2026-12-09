import Link from "next/link";
import { getNotesPage } from "@/lib/queries";
import { Badge, EmptyState, SectionHeading } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ path: "/notes", title: "Study Notes", description: "Bilingual study notes for WBSSC and Railway exams - one topic, one page, English and Bengali side by side." });

export default async function NotesPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  const page = Math.max(1, Number.parseInt(searchParams.page ?? "1", 10) || 1);
  const { notes, total, pageCount } = await getNotesPage(page);

  const buildPageHref = (target: number) => {
    const params = new URLSearchParams();
    if (target > 1) params.set("page", String(target));
    const s = params.toString();
    return s ? `/notes?${s}` : "/notes";
  };

  return (
    <div className="container-page py-12">
      <SectionHeading
        eyebrow="Revision library"
        title="Study notes"
        description="Concise, high-yield notes across every exam track. Read once, revise often."
      />

      <div className="mt-9">
        {notes.length === 0 ? (
          <EmptyState title="No notes yet" description="Study notes will appear here once added." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => (
              <Link
                key={note.id}
                href={`/notes/${note.slug}`}
                className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
              >
                <div className="flex items-center justify-between">
                  <Badge tone="brand">{note.exam.shortName}</Badge>
                  <span className="text-[11px] font-medium text-ink-400">
                    {note.subject?.name ?? "General"} · {note.readMinutes} min
                  </span>
                </div>
                <h3 className="mt-3 text-[15px] font-bold leading-snug text-ink-900 group-hover:text-brand-700">
                  {note.title}
                </h3>
                <p className="mt-1.5 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-500">
                  {note.summary}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
                  Read note
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {pageCount > 1 ? (
        <nav className="mt-8 flex items-center justify-between text-sm" aria-label="Notes pagination">
          <span className="text-ink-400">
            Page {page} of {pageCount} · {total} {total === 1 ? "note" : "notes"}
          </span>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={buildPageHref(page - 1)} className="btn-secondary">
                Previous
              </Link>
            ) : null}
            {page < pageCount ? (
              <Link href={buildPageHref(page + 1)} className="btn-secondary">
                Next
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
