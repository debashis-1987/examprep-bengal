import Link from "next/link";
import { notFound } from "next/navigation";
import { getNoteBySlug } from "@/lib/queries";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { Markdown } from "@/components/markdown";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const note = await getNoteBySlug(params.slug);
  return { title: note ? note.title : "Note" };
}

export default async function NoteDetailPage({ params }: { params: { slug: string } }) {
  const note = await getNoteBySlug(params.slug);
  if (!note) notFound();

  return (
    <div className="container-page py-10">
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-ink-400">
        <Link href="/notes" className="hover:text-ink-700">Study notes</Link>
        <span>/</span>
        <Link href={`/exams/${note.exam.slug}`} className="hover:text-ink-700">
          {note.exam.shortName}
        </Link>
        <span>/</span>
        <span className="font-medium text-ink-600">{note.subject?.name ?? "General"}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_18rem]">
        <article>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{note.subject?.name ?? "General"}</Badge>
            <Badge tone="ink">{note.exam.shortName}</Badge>
            <span className="text-xs font-medium text-ink-400">
              {note.readMinutes} min read · Updated {formatDate(note.updatedAt)}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
            {note.title}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-500">{note.summary}</p>

          <div className="card mt-7 p-6 sm:p-8">
            <Markdown content={note.content} />
          </div>
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
            <p className="text-sm font-bold text-brand-800">Practice what you read</p>
            <p className="mt-1.5 text-sm leading-relaxed text-brand-900/70">
              Attempt a mock from {note.exam.shortName} to test these concepts.
            </p>
            <Link href={`/exams/${note.exam.slug}`} className="btn-primary mt-3 w-full">
              Go to exam
            </Link>
          </div>
          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-400">Exam</p>
            <p className="mt-1.5 text-sm font-semibold text-ink-800">{note.exam.name}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
