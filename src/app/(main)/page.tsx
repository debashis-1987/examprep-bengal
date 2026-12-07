import Link from "next/link";
import { getExamCards } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";
import { Badge, SectionHeading } from "@/components/ui";
import { CATEGORY_LABEL, categoryTone } from "@/lib/utils";

// Home reads session + catalogue, so it is always rendered per request; this
// also keeps `next build` from touching the database on a fresh clone.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [exams, user] = await Promise.all([getExamCards(), getCurrentUser()]);
  const totalQuestions = exams.reduce((s, e) => s + e._count.questions, 0);
  const totalTests = exams.reduce((s, e) => s + e._count.tests, 0);
  const totalNotes = exams.reduce((s, e) => s + e._count.notes, 0);

  return (
    <>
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
                Built for West Bengal aspirants
              </Badge>
              <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-ink-900 sm:text-5xl">
                Prepare for{" "}
                <span className="bg-gradient-to-r from-brand-600 to-brand-400 bg-clip-text text-transparent">
                  WBCS, WBSSC &amp; Bank
                </span>{" "}
                exams with real mock tests.
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-500 sm:text-base">
                Time-bound full-length mocks, sectional practice, detailed
                solutions and concise study notes — all mapped to the actual exam
                pattern with negative marking.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {user ? (
                  <Link href="/dashboard" className="btn-primary px-6 py-3">
                    Go to dashboard
                  </Link>
                ) : (
                  <Link href="/signup" className="btn-primary px-6 py-3">
                    Start practising free
                  </Link>
                )}
                <Link href="/exams" className="btn-secondary px-6 py-3">
                  Browse exams
                </Link>
              </div>

              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4">
                {[
                  { label: "Questions", value: totalQuestions },
                  { label: "Mock tests", value: totalTests },
                  { label: "Study notes", value: totalNotes },
                ].map((stat) => (
                  <div key={stat.label}>
                    <dt className="text-xs font-medium uppercase tracking-wide text-ink-400">
                      {stat.label}
                    </dt>
                    <dd className="mt-0.5 text-2xl font-extrabold text-ink-900">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="animate-rise [animation-delay:120ms]">
              <MockPreview />
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            eyebrow="Exam tracks"
            title="Pick your examination"
            description="Each track carries its own subjects, question bank, mocks and revision notes."
          />
          <Link href="/exams" className="btn-secondary">
            View all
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
                    {CATEGORY_LABEL[exam.category] ?? exam.category}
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
              <div className="mt-5 flex items-center gap-4 border-t border-ink-100 pt-4 text-xs font-medium text-ink-500">
                <span>{exam._count.questions} questions</span>
                <span className="h-1 w-1 rounded-full bg-ink-300" />
                <span>{exam._count.tests} mocks</span>
                <span className="h-1 w-1 rounded-full bg-ink-300" />
                <span>{exam._count.notes} notes</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-page py-12">
        <SectionHeading
          eyebrow="Why exam aspirants use it"
          title="Practice that mirrors the real paper"
          description="Exam-accurate timing, negative marking and instant analytics so you know exactly where you stand."
          align="center"
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Real exam pattern",
              body: "Negative marking, sectional timing and a question palette just like the actual CBT interface.",
              icon: (
                <path d="M12 8v4l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              ),
            },
            {
              title: "Instant analytics",
              body: "Accuracy, attempt rate and per-exam history after every submission.",
              icon: (
                <path d="M4 19V9m5 10V5m5 14v-7m5 7V8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              ),
            },
            {
              title: "Detailed solutions",
              body: "Every question ships with the correct answer and a clear explanation.",
              icon: (
                <path d="M9 12h6m-6 4h6M8 4h8a2 2 0 0 1 2 2v14l-6-3-6 3V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              ),
            },
            {
              title: "Curated notes",
              body: "Short, revision-ready notes for polity, arithmetic, banking awareness and more.",
              icon: (
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              ),
            },
          ].map((feature) => (
            <div key={feature.title} className="card p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  {feature.icon}
                </svg>
              </span>
              <h3 className="mt-4 text-base font-bold text-ink-900">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{feature.body}</p>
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
            <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Your next attempt deserves a smarter mock.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-white/60">
              Create a free account, take your first full-length test and get a
              clear read on your strengths.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={user ? "/exams" : "/signup"} className="btn bg-white px-6 py-3 text-ink-900 hover:bg-ink-100">
                {user ? "Take a mock test" : "Create free account"}
              </Link>
              <Link href="/notes" className="btn border border-white/20 px-6 py-3 text-white hover:bg-white/10">
                Read study notes
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function MockPreview() {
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
        <span className="rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-ink-500 shadow-sm">
          11:42 remaining
        </span>
      </div>
      <div className="p-6">
        <div className="flex items-center justify-between text-xs font-medium text-ink-400">
          <span>Question 7 of 12</span>
          <span className="chip bg-brand-50 text-brand-700">General Studies</span>
        </div>
        <p className="mt-3 text-[15px] font-semibold leading-relaxed text-ink-900">
          The Tropic of Cancer does NOT pass through which of the following
          Indian states?
        </p>
        <div className="mt-4 space-y-2.5">
          {opts.map((o) => (
            <div
              key={o.key}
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
            <span className="btn-secondary !px-3 !py-1.5 text-xs">Previous</span>
            <span className="btn-primary !px-3 !py-1.5 text-xs">Save &amp; Next</span>
          </div>
          <span className="text-xs font-medium text-ink-400">Mark for review</span>
        </div>
      </div>
    </div>
  );
}
