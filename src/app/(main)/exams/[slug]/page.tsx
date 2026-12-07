import Link from "next/link";
import { notFound } from "next/navigation";
import { getExamBySlug } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";
import { Badge } from "@/components/ui";
import { CATEGORY_LABEL, formatDate } from "@/lib/utils";
import { StartTestButton } from "@/components/start-test-button";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const exam = await getExamBySlug(params.slug);
  return { title: exam ? exam.shortName : "Exam" };
}

export default async function ExamDetailPage({ params }: { params: { slug: string } }) {
  const [exam, user] = await Promise.all([getExamBySlug(params.slug), getCurrentUser()]);
  if (!exam) notFound();

  const tone =
    exam.category === "BANKING" ? "amber" : exam.category === "SSC" ? "emerald" : "brand";

  return (
    <div className="container-page py-10">
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-ink-400">
        <Link href="/exams" className="hover:text-ink-700">Exams</Link>
        <span>/</span>
        <span className="font-medium text-ink-600">{exam.shortName}</span>
      </nav>

      <div className="card overflow-hidden">
        <div className="relative border-b border-ink-100 bg-gradient-to-br from-ink-50 to-white p-7 sm:p-9">
          <Badge tone={tone}>{CATEGORY_LABEL[exam.category] ?? exam.category}</Badge>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight text-ink-900">
            {exam.name}
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-500">
            {exam.description}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {exam.subjects.map((s) => (
              <span key={s.id} className="chip bg-white text-ink-600 ring-1 ring-ink-200">
                {s.name}
              </span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 divide-ink-100 sm:grid-cols-4 sm:divide-x">
          {[
            { label: "Questions", value: exam._count.questions },
            { label: "Mock tests", value: exam.tests.length },
            { label: "Notes", value: exam.notes.length },
            { label: "Subjects", value: exam.subjects.length },
          ].map((s) => (
            <div key={s.label} className="px-6 py-4">
              <p className="text-xl font-extrabold text-ink-900">{s.value}</p>
              <p className="text-xs text-ink-400">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-extrabold tracking-tight text-ink-900">
              Mock tests
            </h2>
            <span className="text-sm text-ink-400">{exam.tests.length} available</span>
          </div>

          <div className="space-y-4">
            {exam.tests.map((test) => (
              <div key={test.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-ink-900">{test.title}</h3>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-ink-500">
                    {test.description}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-ink-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Dot /> {test._count.questions} questions
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Dot /> {test.durationMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Dot /> {test.marksPerQuestion} mark/question
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-rose-600">
                      −{test.negativeMarking} negative
                    </span>
                  </div>
                </div>
                <div className="shrink-0">
                  {user ? (
                    <StartTestButton testId={test.id} />
                  ) : (
                    <Link href="/login" className="btn-secondary">
                      Log in to attempt
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-extrabold tracking-tight text-ink-900">
                Study notes
              </h2>
              <Link href="/notes" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                All notes
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {exam.notes.map((note) => (
                <Link
                  key={note.id}
                  href={`/notes/${note.slug}`}
                  className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-ink-400">
                    <span>{note.subject?.name ?? "General"}</span>
                    <span className="h-1 w-1 rounded-full bg-ink-300" />
                    <span>{note.readMinutes} min read</span>
                  </div>
                  <h3 className="mt-2 text-[15px] font-bold leading-snug text-ink-900 group-hover:text-brand-700">
                    {note.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-500">
                    {note.summary}
                  </p>
                  <p className="mt-3 text-[11px] text-ink-400">
                    Updated {formatDate(note.updatedAt)}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="card p-6">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink-400">
              Exam pattern
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              {exam.subjects.map((s) => {
                const count = exam.notes.filter((n) => n.subjectId === s.id).length;
                return (
                  <li key={s.id} className="flex items-center justify-between gap-3">
                    <span className="text-ink-700">{s.name}</span>
                    <span className="text-xs font-semibold text-ink-400">
                      {count > 0 ? `${count} notes` : "—"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-6">
            <h3 className="text-sm font-bold text-brand-800">Attempting a mock</h3>
            <p className="mt-2 text-sm leading-relaxed text-brand-900/70">
              Each test is timed and scored with negative marking. Your answers
              save as you go, so you can safely refresh or step away.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Dot() {
  return <span className="inline-block h-1.5 w-1.5 rounded-full bg-ink-300" />;
}
