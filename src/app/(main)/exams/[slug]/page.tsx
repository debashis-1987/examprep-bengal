import Link from "next/link";
import { notFound } from "next/navigation";
import { getExamBySlug } from "@/lib/queries";
import { SYLLABUS } from "@/data/syllabus";
import { JsonLd, examJsonLd } from "@/components/json-ld";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { Badge } from "@/components/ui";
import { categoryTone, cn, formatDate } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { categoryLabel, t, tf, type UiKey } from "@/lib/ui-strings";
import { StartTestButton } from "@/components/start-test-button";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const exam = await getExamBySlug(slug);
  if (!exam) return { title: "Exams", robots: { index: false, follow: false } };
  return pageMetadata({
    path: `/exams/${exam.slug}`,
    title: `${exam.shortName} — syllabus, pattern and mock tests`,
    description: exam.description ?? undefined,
  });
}

export default async function ExamDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [exam, user] = await Promise.all([getExamBySlug(slug), getCurrentUser()]);
  const lang = await getLang();
  // A hidden or unknown exam has no page. This used to `redirect("/exams")` because a streamed
  // response had already flushed 200 headers by the time the data resolved, so notFound() produced a
  // soft 404. With the root loading boundary gone the page is not streamed before the lookup, and a
  // real 404 is what a typo'd or hidden slug deserves.
  if (!exam) notFound();

  const L = textLangProps(lang);
  const tone = categoryTone(exam.category);

  const summary: Array<{ key: string; label: UiKey; value: number }> = [
    { key: "questions", label: "examDetail.statQuestions", value: exam._count.questions },
    { key: "tests", label: "examDetail.statMockTests", value: exam.tests.length },
    { key: "notes", label: "examDetail.statNotes", value: exam.notes.length },
    { key: "subjects", label: "examDetail.statSubjects", value: exam.subjects.length },
  ];

  return (
    <div className="container-page py-10">
      <JsonLd data={examJsonLd(exam, exam._count.questions, exam.tests.length)} />
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-ink-400">
        <Link
          href="/exams"
          {...L}
          className={cn(L.className, "hover:text-ink-700")}
        >
          {t(lang, "examDetail.breadcrumbExams")}
        </Link>
        <span>/</span>
        <span className="font-medium text-ink-600">{exam.shortName}</span>
      </nav>

      <div className="card overflow-hidden">
        <div className="relative border-b border-ink-100 bg-gradient-to-br from-ink-50 to-white p-7 sm:p-9">
          <Badge tone={tone}>{categoryLabel(exam.category, lang)}</Badge>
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
          {SYLLABUS[exam.slug] ? (
            <div className="mt-6">
              <Link
                href={`/exams/${exam.slug}/syllabus`}
                {...L}
                className={cn(L.className, "btn-secondary inline-flex")}
              >
                {t(lang, "examDetail.syllabusLink")}
              </Link>
            </div>
          ) : null}
        </div>
        <div className="grid grid-cols-2 divide-ink-100 sm:grid-cols-4 sm:divide-x">
          {summary.map((s) => (
            <div key={s.key} className="px-6 py-4">
              <p className="text-xl font-extrabold text-ink-900">{s.value}</p>
              <p
                {...L}
                className={cn(L.className, "text-xs text-ink-400")}
              >
                {t(lang, s.label)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {exam.stages.length > 0 ? (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2
              {...L}
              className={cn(L.className, "text-xl font-extrabold tracking-tight text-ink-900")}
            >
              {t(lang, "examDetail.stagesHeading")}
            </h2>
            <span {...L} className={cn(L.className, "text-sm text-ink-400")}>
              {tf(lang, "examDetail.stageCount", { count: exam.stages.length })}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {exam.stages.map((stage) => {
              const sections = parseSections(stage.sectionsJson);
              return (
                <div key={stage.id} className="card p-5">
                  <h3 className="text-base font-bold text-ink-900">{stage.name}</h3>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <span {...L} className={cn(L.className, "text-ink-500")}>
                      {t(lang, "examDetail.duration")}
                    </span>
                    <span
                      {...L}
                      className={cn(L.className, "text-right font-semibold text-ink-900")}
                    >
                      {tf(lang, "examDetail.durationValue", { minutes: stage.durationMinutes })}
                    </span>
                    <span {...L} className={cn(L.className, "text-ink-500")}>
                      {t(lang, "examDetail.questions")}
                    </span>
                    <span
                      {...L}
                      className={cn(L.className, "text-right font-semibold text-ink-900")}
                    >
                      {stage.totalQuestions}
                    </span>
                    <span {...L} className={cn(L.className, "text-ink-500")}>
                      {t(lang, "examDetail.marksPerQuestion")}
                    </span>
                    <span
                      {...L}
                      className={cn(L.className, "text-right font-semibold text-ink-900")}
                    >
                      {stage.marksPerQuestion}
                    </span>
                    <span {...L} className={cn(L.className, "text-ink-500")}>
                      {t(lang, "examDetail.negativeMarking")}
                    </span>
                    <span
                      {...L}
                      className={cn(L.className, "text-right font-semibold text-rose-600")}
                    >
                      {stage.negativeMarking > 0
                        ? `−${roundMarks(stage.negativeMarking)}`
                        : t(lang, "examDetail.none")}
                    </span>
                  </div>
                  {sections.length > 0 ? (
                    <ul className="mt-3 flex flex-wrap gap-1.5 border-t border-ink-100 pt-3">
                      {sections.map((s) => (
                        <li key={s.name} className="chip bg-ink-50 text-ink-600">
                          {s.name} · {s.questions}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {exam.topics.length > 0 ? (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2
              {...L}
              className={cn(L.className, "text-xl font-extrabold tracking-tight text-ink-900")}
            >
              {t(lang, "examDetail.topicsHeading")}
            </h2>
            <span {...L} className={cn(L.className, "text-sm text-ink-400")}>
              {tf(lang, "examDetail.topicCount", { count: exam.topics.length })}
            </span>
          </div>
          <div className="card flex flex-wrap gap-2 p-5">
            {exam.topics.map((topic) => (
              <span
                key={topic.id}
                className="chip bg-white text-ink-700 ring-1 ring-ink-200"
                title={topic.path}
              >
                {topic.nameEn}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2
              {...L}
              className={cn(L.className, "text-xl font-extrabold tracking-tight text-ink-900")}
            >
              {t(lang, "examDetail.mockTests")}
            </h2>
            <span {...L} className={cn(L.className, "text-sm text-ink-400")}>
              {tf(lang, "examDetail.available", { count: exam.tests.length })}
            </span>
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
                  <div
                    {...L}
                    className={cn(
                      L.className,
                      "mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-ink-500"
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Dot /> {tf(lang, "examDetail.testQuestions", { count: test._count.questions })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Dot /> {tf(lang, "examDetail.testMinutes", { minutes: test.durationMinutes })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Dot /> {tf(lang, "examDetail.testMarks", { marks: test.marksPerQuestion })}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-rose-600">
                      {tf(lang, "examDetail.testNegative", { marks: test.negativeMarking })}
                    </span>
                  </div>
                </div>
                <div className="shrink-0">
                  {user ? (
                    <StartTestButton testId={test.id} lang={lang} />
                  ) : (
                    <Link
                      href="/login"
                      {...L}
                      className={cn(L.className, "btn-secondary")}
                    >
                      {t(lang, "examDetail.loginToAttempt")}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <div className="mb-4 flex items-center justify-between">
              <h2
                {...L}
                className={cn(L.className, "text-xl font-extrabold tracking-tight text-ink-900")}
              >
                {t(lang, "examDetail.studyNotes")}
              </h2>
              <Link
                href="/notes"
                {...L}
                className={cn(
                  L.className,
                  "text-sm font-semibold text-brand-600 hover:text-brand-700"
                )}
              >
                {t(lang, "examDetail.allNotes")}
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
                    <span>{note.subject?.name ?? t(lang, "examDetail.general")}</span>
                    <span className="h-1 w-1 rounded-full bg-ink-300" />
                    <span {...L} className={L.className}>
                      {tf(lang, "examDetail.minRead", { count: note.readMinutes })}
                    </span>
                  </div>
                  <h3 className="mt-2 text-[15px] font-bold leading-snug text-ink-900 group-hover:text-brand-700">
                    {note.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-500">
                    {note.summary}
                  </p>
                  <p {...L} className={cn(L.className, "mt-3 text-[11px] text-ink-400")}>
                    {tf(lang, "examDetail.updated", {
                      date: formatDate(note.updatedAt, lang),
                    })}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="card p-6">
            <h3
              {...L}
              className={cn(
                L.className,
                "text-sm font-bold text-ink-400",
                lang === "bn" ? undefined : "uppercase tracking-wide"
              )}
            >
              {t(lang, "examDetail.examPattern")}
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              {exam.subjects.map((s) => {
                const count = exam.notes.filter((n) => n.subjectId === s.id).length;
                return (
                  <li key={s.id} className="flex items-center justify-between gap-3">
                    <span className="text-ink-700">{s.name}</span>
                    <span {...L} className={cn(L.className, "text-xs font-semibold text-ink-400")}>
                      {count > 0 ? tf(lang, "examDetail.notesCount", { count }) : "—"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-6">
            <h3 {...L} className={cn(L.className, "text-sm font-bold text-brand-800")}>
              {t(lang, "examDetail.attemptingMock")}
            </h3>
            <p
              {...L}
              className={cn(L.className, "mt-2 text-sm leading-relaxed text-brand-900/70")}
            >
              {t(lang, "examDetail.attemptingMockBody")}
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

type StageSection = { name: string; questions: number };

function parseSections(json: string): StageSection[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is StageSection =>
        s && typeof s.name === "string" && typeof s.questions === "number"
    );
  } catch {
    return [];
  }
}

function roundMarks(value: number): string {
  return String(Math.round(value * 100) / 100);
}
