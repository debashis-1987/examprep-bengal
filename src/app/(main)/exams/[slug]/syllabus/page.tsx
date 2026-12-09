import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getExamBySlug } from "@/lib/queries";
import { getLang } from "@/lib/lang";
import { SYLLABUS } from "@/data/syllabus";
import { cn } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { t, tf } from "@/lib/ui-strings";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const exam = await getExamBySlug(slug);
  if (!exam) return { title: "Exams", robots: { index: false, follow: false } };
  const lang = await getLang();
  return {
    title: tf(lang, "syllabus.metaTitle", { exam: exam.shortName }),
    description: tf(lang, "syllabus.metaDescription", { exam: exam.name }),
  };
}

/** Numbers on this page come from the notification only; a null is rendered as "not notified". */
export default async function SyllabusPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const exam = await getExamBySlug(slug);
  // A hidden or typo'd exam has no syllabus page and deserves a real 404. This used to redirect
  // because the streamed shell had already sent 200; the root loading boundary that caused it is gone.
  if (!exam) notFound();
  const syllabus = SYLLABUS[exam.slug];
  if (!syllabus) redirect(`/exams/${exam.slug}`);

  const lang = await getLang();
  const L = textLangProps(lang);
  const cls = (base: string) => cn(L.className, base);

  return (
    <div className="container-page py-10">
      <Link href={`/exams/${exam.slug}`} className="text-sm text-ink-500 hover:text-ink-800">
        ← {tf(lang, "syllabus.backToExam", { exam: exam.shortName })}
      </Link>

      <header className="mt-4">
        <p {...L} className={cls("text-xs font-bold uppercase tracking-wider text-brand-600")}>
          {t(lang, "syllabus.eyebrow")}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-900">
          {exam.name}
        </h1>
        <p {...L} className={cls("mt-1 text-lg font-semibold text-ink-600")}>
          {t(lang, "syllabus.title")}
        </p>
        <p {...L} className={cls("mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-500")}>
          {t(lang, "syllabus.intro")}
        </p>
      </header>

      <div className="mt-8 space-y-6">
        {syllabus.stages.map((stage) => (
          <section key={stage.name} className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="text-xl font-extrabold tracking-tight text-ink-900">{stage.name}</h2>
              {stage.verified ? null : (
                <span
                  {...L}
                  className={cls("rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700")}
                >
                  {t(lang, "syllabus.unverified")}
                </span>
              )}
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-ink-50 px-3 py-2">
                <dt {...L} className={cls("text-xs text-ink-500")}>
                  {t(lang, "syllabus.duration")}
                </dt>
                <dd {...L} className={cls("mt-0.5 font-bold text-ink-900")}>
                  {stage.durationMinutes === null
                    ? t(lang, "syllabus.notNotified")
                    : tf(lang, "syllabus.minutes", { minutes: stage.durationMinutes })}
                </dd>
              </div>
              <div className="rounded-lg bg-ink-50 px-3 py-2">
                <dt {...L} className={cls("text-xs text-ink-500")}>
                  {t(lang, "syllabus.negative")}
                </dt>
                <dd {...L} className={cls("mt-0.5 font-bold text-ink-900")}>
                  {stage.negativeMarking === null
                    ? t(lang, "syllabus.notNotified")
                    : stage.negativeMarking === 0
                      ? t(lang, "syllabus.none")
                      : t(lang, "syllabus.oneThird")}
                </dd>
              </div>
              <div className="rounded-lg bg-ink-50 px-3 py-2">
                <dt {...L} className={cls("text-xs text-ink-500")}>
                  {t(lang, "syllabus.sections")}
                </dt>
                <dd {...L} className={cls("mt-0.5 font-bold text-ink-900")}>
                  {stage.sections.length}
                </dd>
              </div>
              <div className="rounded-lg bg-ink-50 px-3 py-2">
                <dt {...L} className={cls("text-xs text-ink-500")}>
                  {t(lang, "syllabus.sourceDate")}
                </dt>
                <dd className="mt-0.5 font-bold text-ink-900">{stage.documentDate ?? "—"}</dd>
              </div>
            </dl>

            <div className="mt-6 space-y-5">
              {stage.sections.map((section) => (
                <div key={section.subject}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 {...L} className={cls("text-base font-bold text-ink-900")}>
                      {lang === "bn" ? section.subjectBn : section.subject}
                    </h3>
                    <span {...L} className={cls("text-sm text-ink-500")}>
                      {section.questions === null
                        ? t(lang, "syllabus.countNotNotified")
                        : tf(lang, "syllabus.questionCount", { count: section.questions })}
                    </span>
                  </div>
                  {section.topics.length > 0 ? (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {section.topics.map((topic) => (
                        <li
                          key={topic.en}
                          {...L}
                          className={cls("chip bg-white text-ink-600 ring-1 ring-ink-200")}
                        >
                          {lang === "bn" ? topic.bn : topic.en}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p {...L} className={cls("mt-2 text-sm text-ink-500")}>
                      {t(lang, "syllabus.broadOnly")}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {stage.notes ? (
              <p {...L} className={cls("mt-5 rounded-lg bg-ink-50 p-3 text-sm text-ink-600")}>
                {stage.notes}
              </p>
            ) : null}

            <p className="mt-4 text-sm">
              <span {...L} className={cls("text-ink-500")}>
                {t(lang, "syllabus.source")}:{" "}
              </span>
              <a
                href={stage.sourceUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="break-all text-brand-700 underline decoration-brand-200 hover:decoration-brand-600"
              >
                {stage.sourceUrl}
              </a>
            </p>
          </section>
        ))}
      </div>

      <div className="mt-8 space-y-3">
        <p {...L} className={cls("rounded-xl bg-white p-4 text-sm text-ink-600 ring-1 ring-ink-200")}>
          {t(lang, "syllabus.practiceNote")}
        </p>
        <p {...L} className={cls("text-xs leading-relaxed text-ink-400")}>
          {t(lang, "syllabus.disclaimer")}
        </p>
      </div>
    </div>
  );
}
