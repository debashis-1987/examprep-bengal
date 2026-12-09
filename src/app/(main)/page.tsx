import Link from "next/link";
import { JsonLd, websiteJsonLd } from "@/components/json-ld";
import { getExamCards } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { Badge, SectionHeading } from "@/components/ui";
import { categoryTone, cn } from "@/lib/utils";
import { textLangProps, type Lang } from "@/lib/i18n";
import { categoryLabel, t, tf, type UiKey } from "@/lib/ui-strings";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ path: "/" });

// Home reads session + catalogue, so it is always rendered per request; this
// also keeps `next build` from touching the database on a fresh clone.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [exams, user] = await Promise.all([getExamCards(), getCurrentUser()]);
  const lang = await getLang();
  const L = textLangProps(lang);
  const totalQuestions = exams.reduce((s, e) => s + e._count.questions, 0);
  const totalTests = exams.reduce((s, e) => s + e._count.tests, 0);
  const totalNotes = exams.reduce((s, e) => s + e._count.notes, 0);

  const stats: Array<{ key: string; label: UiKey; value: number }> = [
    { key: "questions", label: "stat.questions", value: totalQuestions },
    { key: "tests", label: "stat.mockTests", value: totalTests },
    { key: "notes", label: "stat.studyNotes", value: totalNotes },
  ];

  const features: Array<{ key: string; title: UiKey; body: UiKey; icon: React.ReactNode }> = [
    {
      key: "pattern",
      title: "home.feature1Title",
      body: "home.feature1Body",
      icon: (
        <path d="M12 8v4l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      ),
    },
    {
      key: "analytics",
      title: "home.feature2Title",
      body: "home.feature2Body",
      icon: (
        <path d="M4 19V9m5 10V5m5 14v-7m5 7V8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      ),
    },
    {
      key: "solutions",
      title: "home.feature3Title",
      body: "home.feature3Body",
      icon: (
        <path d="M9 12h6m-6 4h6M8 4h8a2 2 0 0 1 2 2v14l-6-3-6 3V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      ),
    },
    {
      key: "notes",
      title: "home.feature4Title",
      body: "home.feature4Body",
      icon: (
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      ),
    },
  ];

  const heroLead = t(lang, "home.heroPre");

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_50%_-10%,rgba(99,85,241,0.16),transparent_70%)]"
        />
        <div className="container-page pb-16 pt-14 sm:pb-20 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="animate-rise">
              <Badge tone="brand" className="mb-5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span {...L} className={L.className}>
                  {t(lang, "home.badge")}
                </span>
              </Badge>
              <h1
                {...L}
                className={cn(
                  L.className,
                  "text-4xl font-extrabold leading-[1.1] tracking-tight text-ink-900 sm:text-5xl"
                )}
              >
                {heroLead ? `${heroLead} ` : null}
                <span className="bg-gradient-to-r from-brand-600 to-brand-400 bg-clip-text text-transparent">
                  {t(lang, "home.heroHighlight")}
                </span>{" "}
                {t(lang, "home.heroPost")}
              </h1>
              <p
                {...L}
                className={cn(
                  L.className,
                  "mt-5 max-w-xl text-[15px] leading-relaxed text-ink-500 sm:text-base"
                )}
              >
                {t(lang, "home.heroSub")}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {user ? (
                  <Link
                    href="/dashboard"
                    {...L}
                    className={cn(L.className, "btn-primary px-6 py-3")}
                  >
                    {t(lang, "home.ctaDashboard")}
                  </Link>
                ) : (
                  <Link
                    href="/signup"
                    {...L}
                    className={cn(L.className, "btn-primary px-6 py-3")}
                  >
                    {t(lang, "home.ctaStartFree")}
                  </Link>
                )}
                <Link
                  href="/exams"
                  {...L}
                  className={cn(L.className, "btn-secondary px-6 py-3")}
                >
                  {t(lang, "home.ctaBrowseExams")}
                </Link>
              </div>

              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4">
                {stats.map((stat) => (
                  <div key={stat.key}>
                    <dt
                      {...L}
                      className={cn(
                        L.className,
                        "text-xs font-medium text-ink-400",
                        lang === "bn" ? undefined : "uppercase tracking-wide"
                      )}
                    >
                      {t(lang, stat.label)}
                    </dt>
                    <dd className="mt-0.5 text-2xl font-extrabold text-ink-900">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="animate-rise [animation-delay:120ms]">
              <MockPreview lang={lang} />
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            eyebrow={t(lang, "home.tracksEyebrow")}
            title={t(lang, "home.tracksTitle")}
            description={t(lang, "home.tracksDescription")}
            lang={lang}
          />
          <Link
            href="/exams"
            {...L}
            className={cn(L.className, "btn-secondary")}
          >
            {t(lang, "home.viewAll")}
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {exams.map((exam) => (
            <Link
              key={exam.id}
              href={`/exams/${exam.slug}`}
              className="group card relative overflow-hidden p-6 transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div className="flex items-start justify-between">
                <div>
                  <Badge tone={categoryTone(exam.category)}>
                    {categoryLabel(exam.category, lang)}
                  </Badge>
                  <h3 className="mt-4 text-xl font-extrabold tracking-tight text-ink-900">
                    {exam.shortName}
                  </h3>
                </div>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink-50 text-ink-400 transition group-hover:bg-brand-50 group-hover:text-brand-600">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M7 17 17 7M17 7H9M17 7v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-500">
                {exam.description}
              </p>
              <div
                {...L}
                className={cn(
                  L.className,
                  "mt-5 flex items-center gap-4 border-t border-ink-100 pt-4 text-xs font-medium text-ink-500"
                )}
              >
                <span>{tf(lang, "exam.questionsShort", { count: exam._count.questions })}</span>
                <span className="h-1 w-1 rounded-full bg-ink-300" />
                <span>{tf(lang, exam._count.tests === 1 ? "exam.mocksShortOne" : "exam.mocksShort", { count: exam._count.tests })}</span>
                <span className="h-1 w-1 rounded-full bg-ink-300" />
                <span>{tf(lang, "exam.notesShort", { count: exam._count.notes })}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-page py-12">
        <SectionHeading
          eyebrow={t(lang, "home.whyEyebrow")}
          title={t(lang, "home.whyTitle")}
          description={t(lang, "home.whyDescription")}
          align="center"
          lang={lang}
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div key={feature.key} className="card p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  {feature.icon}
                </svg>
              </span>
              <h3
                {...L}
                className={cn(L.className, "mt-4 text-base font-bold text-ink-900")}
              >
                {t(lang, feature.title)}
              </h3>
              <p
                {...L}
                className={cn(L.className, "mt-1.5 text-sm leading-relaxed text-ink-500")}
              >
                {t(lang, feature.body)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-16">
        <div className="relative overflow-hidden rounded-3xl bg-ink-900 px-6 py-14 text-center sm:px-12">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_50%_0%,rgba(99,85,241,0.35),transparent_70%)]"
          />
          <div className="relative">
            <h2
              {...L}
              className={cn(
                L.className,
                "mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
              )}
            >
              {t(lang, "home.ctaTitle")}
            </h2>
            <p
              {...L}
              className={cn(
                L.className,
                "mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-white/60"
              )}
            >
              {t(lang, "home.ctaBody")}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href={user ? "/exams" : "/signup"}
                {...L}
                className={cn(
                  L.className,
                  "btn bg-white px-6 py-3 text-ink-900 hover:bg-ink-100"
                )}
              >
                {user ? t(lang, "home.ctaTakeMock") : t(lang, "home.ctaCreateAccount")}
              </Link>
              <Link
                href="/notes"
                {...L}
                className={cn(
                  L.className,
                  "btn border border-white/20 px-6 py-3 text-white hover:bg-white/10"
                )}
              >
                {t(lang, "home.ctaReadNotes")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function MockPreview({ lang }: { lang: Lang }) {
  const L = textLangProps(lang);
  // Sample question and options are placeholder question content and stay in
  // English, like real question text until Bengali `QuestionText` rows exist.
  const opts = [
    { key: "A", text: "Rajasthan" },
    { key: "B", text: "Madhya Pradesh" },
    { key: "C", text: "Odisha", selected: true },
    { key: "D", text: "West Bengal" },
  ];
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-ink-100 bg-ink-50/60 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>
        <span
          {...L}
          className={cn(
            L.className,
            "flex items-center gap-1.5 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-ink-500 shadow-sm"
          )}
        >
          {tf(lang, "mock.remaining", { time: "11:42" })}
          {/* The preview is a static illustration, not a live timer. */}
          <span className="rounded bg-ink-100 px-1 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-500">
            {t(lang, "home.sampleLabel")}
          </span>
        </span>
      </div>
      <div className="p-6">
        <div className="flex items-center justify-between text-xs font-medium text-ink-400">
          <span {...L} className={L.className}>
            {tf(lang, "mock.questionOf", { current: 7, total: 12 })}
          </span>
          <span {...L} className={cn(L.className, "chip bg-brand-50 text-brand-700")}>
            {t(lang, "mock.subject")}
          </span>
        </div>
        <p className="mt-3 text-[15px] font-semibold leading-relaxed text-ink-900" lang="en">
          The Tropic of Cancer does NOT pass through which of the following
          Indian states?
        </p>
        <div className="mt-4 space-y-2.5">
          {opts.map((o) => (
            <div
              key={o.key}
              lang="en"
              className={
                "flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition " +
                (o.selected
                  ? "border-brand-400 bg-brand-50/60 text-ink-900"
                  : "border-ink-200 text-ink-600")
              }
            >
              <span
                className={
                  "grid h-6 w-6 place-items-center rounded-full border text-xs font-bold " +
                  (o.selected
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-ink-300 text-ink-400")
                }
              >
                {o.key}
              </span>
              {o.text}
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-ink-100 pt-4">
          <div className="flex gap-2">
            <span
              {...L}
              className={cn(L.className, "btn-secondary !px-3 !py-1.5 text-xs")}
            >
              {t(lang, "mock.previous")}
            </span>
            <span
              {...L}
              className={cn(L.className, "btn-primary !px-3 !py-1.5 text-xs")}
            >
              {t(lang, "mock.saveNext")}
            </span>
          </div>
          <span
            {...L}
            className={cn(L.className, "text-xs font-medium text-ink-400")}
          >
            {t(lang, "mock.markForReview")}
          </span>
        </div>
      </div>
    </div>
  );
}

