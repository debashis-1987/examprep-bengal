import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { NoteForm } from "@/components/admin/note-form";
import { deleteNoteAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Admin · Notes" };

export default async function AdminNotesPage() {
  await requireAdminPage();
  const [exams, notes] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { createdAt: "asc" },
      include: { subjects: { orderBy: { name: "asc" } } },
    }),
    prisma.note.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        exam: { select: { shortName: true } },
        subject: { select: { name: true } },
      },
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Study notes</h1>
      <p className="mt-1 text-sm text-ink-500">Publish revision notes for students.</p>

      <div className="mt-6">
        <NoteForm exams={exams} />
      </div>

      <h2 className="mb-3 mt-9 text-sm font-bold uppercase tracking-wide text-ink-400">
        Published notes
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
    </div>
  );
}
