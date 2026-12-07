import Link from "next/link";
import { getExamCards } from "@/lib/queries";
import { Badge, SectionHeading } from "@/components/ui";
import { CATEGORY_LABEL, categoryTone } from "@/lib/utils";

export const metadata = { title: "Exams" };

// Render at request time. The catalog is data-driven and cached at the data
// layer (tag "exams"), so we never prerender it against a build-time database —
// that is what lets `next build` succeed on an empty DB / inside Docker where
// no database exists yet.
export const dynamic = "force-dynamic";

export default async function ExamsPage() {
  const exams = await getExamCards();

  return (
    <div className="container-page py-12">
      <SectionHeading
        eyebrow="Exam catalogue"
        title="All exam tracks"
        description="Choose your examination to see its mock tests, question bank and study notes."
      />

      <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {exams.map((exam) => {
          const tone = categoryTone(exam.category);
          return (
            <Link
              key={exam.id}
              href={`/exams/${exam.slug}`}
              className="group card flex flex-col p-6 transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div className="flex items-center justify-between">
                <Badge tone={tone}>{CATEGORY_LABEL[exam.category] ?? exam.category}</Badge>
                <span className="text-xs font-semibold text-ink-400">{exam.shortName}</span>
              </div>
              <h3 className="mt-4 text-lg font-extrabold leading-snug tracking-tight text-ink-900">
                {exam.name}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-500">
                {exam.description}
              </p>
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-ink-100 pt-4 text-center">
                <div>
                  <p className="text-base font-extrabold text-ink-900">{exam._count.questions}</p>
                  <p className="text-[11px] text-ink-400">Questions</p>
                </div>
                <div>
                  <p className="text-base font-extrabold text-ink-900">{exam._count.tests}</p>
                  <p className="text-[11px] text-ink-400">Mocks</p>
                </div>
                <div>
                  <p className="text-base font-extrabold text-ink-900">{exam._count.notes}</p>
                  <p className="text-[11px] text-ink-400">Notes</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
