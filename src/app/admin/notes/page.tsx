import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { NoteForm } from "@/components/admin/note-form";
import { deleteNoteAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Admin · Notes" };

const PAGE_SIZE = 25;

export default async function AdminNotesPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  await requireAdminPage();
  const page = Math.max(1, Number.parseInt(searchParams.page ?? "1", 10) || 1);

  const [exams, total, notes] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { createdAt: "asc" },
      take: 100,
      select: {
        id: true,
        shortName: true,
        subjects: { orderBy: { name: "asc" }, select: { id: true, name: true } },
      },
    }),
    prisma.note.count({ where: { kind: "NOTE" } }),
    prisma.note.findMany({
      where: { kind: "NOTE" },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        slug: true,
        readMinutes: true,
        updatedAt: true,
        exam: { select: { shortName: true } },
        subject: { select: { name: true } },
      },
    }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (target: number) =>
    target > 1 ? `/admin/notes?page=${target}` : "/admin/notes";

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Study notes</h1>
      <p className="mt-1 text-sm text-ink-500">Publish revision notes for students.</p>

      <div className="mt-6">
        <NoteForm exams={exams} />
      </div>

      <h2 className="mb-3 mt-9 text-sm font-bold uppercase tracking-wide text-ink-400">
        Published notes ({total})
      </h2>
      <div className="card divide-y divide-ink-100 overflow-hidden">
        {notes.map((n) => (
          <div key={n.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink-900">{n.title}</p>
              <p className="mt-0.5 text-xs text-ink-400">
                {n.exam.shortName} · {n.subject?.name ?? "General"} · {n.readMinutes} min ·{" "}
                {formatDate(n.updatedAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="brand">/notes/{n.slug.slice(0, 18)}…</Badge>
              <Link
                href={`/admin/notes/${n.id}/edit`}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-100"
              >
                Edit
              </Link>
              <form action={deleteNoteAction}>
                <input type="hidden" name="id" value={n.id} />
                <button type="submit" className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">
                  Delete
                </button>
              </form>
            </div>
          </div>
        ))}
        {notes.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-ink-400">No notes yet.</p>
        ) : null}
      </div>

      {pageCount > 1 ? (
        <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Admin notes pagination">
          <span className="text-ink-400">Page {page} of {pageCount}</span>
          <div className="flex gap-2">
            {page > 1 ? <Link href={pageHref(page - 1)} className="btn-secondary">Previous</Link> : null}
            {page < pageCount ? <Link href={pageHref(page + 1)} className="btn-secondary">Next</Link> : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
