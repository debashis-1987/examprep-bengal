import Link from "next/link";
import { getExamCards } from "@/lib/queries";
import { getLang } from "@/lib/lang";
import { Badge, SectionHeading } from "@/components/ui";
import { categoryTone, cn } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { categoryLabel, t, type UiKey } from "@/lib/ui-strings";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ path: "/exams", title: "Exams", description: "Every exam on ExamPrep Bengal: WBSSC Group C & D and RRB NTPC, Group D and ALP, with pattern, syllabus and mock tests." });

// Render at request time. The catalog is data-driven and cached at the data
// layer (tag "exams"), so we never prerender it against a build-time database —
// that is what lets `next build` succeed on an empty DB / inside Docker where
// no database exists yet.
export const dynamic = "force-dynamic";

const cardStats: Array<{ key: "questions" | "tests" | "notes"; label: UiKey }> = [
  { key: "questions", label: "exams.cardQuestions" },
  { key: "tests", label: "exams.cardMocks" },
  { key: "notes", label: "exams.cardNotes" },
];

export default async function ExamsPage() {
  const exams = await getExamCards();
  const lang = await getLang();
  const L = textLangProps(lang);

  return (
    <div className="container-page py-12">
      <SectionHeading
        eyebrow={t(lang, "exams.eyebrow")}
        title={t(lang, "exams.title")}
        description={t(lang, "exams.description")}
        lang={lang}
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
                <Badge tone={tone}>{categoryLabel(exam.category, lang)}</Badge>
                <span className="text-xs font-semibold text-ink-400">{exam.shortName}</span>
              </div>
              <h3 className="mt-4 text-lg font-extrabold leading-snug tracking-tight text-ink-900">
                {exam.name}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-500">
                {exam.description}
              </p>
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-ink-100 pt-4 text-center">
                {cardStats.map((stat) => (
                  <div key={stat.key}>
                    <p className="text-base font-extrabold text-ink-900">{exam._count[stat.key]}</p>
                    <p
                      {...L}
                      className={cn(L.className, "text-[11px] text-ink-400")}
                    >
                      {t(lang, stat.label)}
                    </p>
                  </div>
                ))}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
