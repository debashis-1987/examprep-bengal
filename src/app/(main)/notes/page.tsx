import Link from "next/link";
import { getNotesIndex } from "@/lib/queries";
import { Badge, EmptyState, SectionHeading } from "@/components/ui";

export const metadata = { title: "Study Notes" };

export default async function NotesPage() {
  const notes = await getNotesIndex();

  const grouped = notes.reduce<Record<string, typeof notes>>((acc, note) => {
    const key = note.exam.shortName;
    (acc[key] ??= []).push(note);
    return acc;
  }, {});

  return (
    <div className="container-page py-12">
      <SectionHeading
        eyebrow="Revision library"
        title="Study notes"
        description="Concise, high-yield notes across every exam track. Read once, revise often."
      />

      <div className="mt-9 space-y-10">
        {Object.entries(grouped).map(([examName, items]) => (
          <section key={examName}>
            <div className="mb-4 flex items-center gap-3">
              <h2 className="text-lg font-extrabold tracking-tight text-ink-900">
                {examName}
              </h2>
              <span className="h-px flex-1 bg-ink-200" />
              <span className="text-xs font-semibold text-ink-400">
                {items.length} {items.length === 1 ? "note" : "notes"}
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((note) => (
                <Link
                  key={note.id}
                  href={`/notes/${note.slug}`}
                  className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <div className="flex items-center justify-between">
                    <Badge tone="brand">{note.subject?.name ?? "General"}</Badge>
                    <span className="text-[11px] font-medium text-ink-400">
                      {note.readMinutes} min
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
          </section>
        ))}

        {notes.length === 0 ? (
          <EmptyState title="No notes yet" description="Study notes will appear here once added." />
        ) : null}
      </div>
    </div>
  );
}
