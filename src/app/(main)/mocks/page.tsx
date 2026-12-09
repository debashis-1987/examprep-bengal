import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getWeeklyMocks } from "@/lib/engagement-queries";
import { Badge, EmptyState, SectionHeading } from "@/components/ui";
import { StartTestButton } from "@/components/start-test-button";
import { VerifyBanner } from "@/components/account-forms";
import { Countdown } from "@/components/countdown";
import { cn, formatDateTime } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { t, tf, splitAt } from "@/lib/ui-strings";
import { withCanonical } from "@/lib/seo";


export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const lang = await getLang();
  return withCanonical({
    title: t(lang, "meta.mocks.title"),
    description: t(lang, "meta.mocks.description"),
  }, "/mocks");
}

export default async function MocksPage() {
  const user = await getCurrentUser();
  const lang = await getLang();
  const L = textLangProps(lang);
  const cls = (base: string) => cn(L.className, base);
  const [closesBefore, closesAfter] = splitAt(lang, "mocks.closesIn", "time");
  const { cards, past } = await getWeeklyMocks(user?.id ?? null);

  return (
    <div className="container-page py-10">
      {user && !user.emailVerifiedAt ? (
        <div className="mb-6">
          <VerifyBanner lang={lang} />
        </div>
      ) : null}
      <SectionHeading
        eyebrow={t(lang, "mocks.eyebrow")}
        title={t(lang, "mocks.title")}
        description={t(lang, "mocks.description")}
        lang={lang}
      />

      {cards.length === 0 ? (
        <div className="mt-9">
          <EmptyState
            title={t(lang, "mocks.emptyTitle")}
            description={t(lang, "mocks.emptyBody")}
            lang={lang}
            action={
              <Link href="/exams" className="btn-primary">
                {t(lang, "dashboard.browseExams")}
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {cards.map((card) => (
            <div key={card.exam.id} className="card flex flex-col p-6">
              <div className="flex items-center justify-between">
                <Badge tone="brand">{card.exam.shortName}</Badge>
                <Badge tone={card.isCurrent ? "emerald" : "ink"}>
                  {card.isCurrent
                    ? tf(lang, "mocks.week", { week: card.isoWeek })
                    : t(lang, "mocks.notBuilt")}
                </Badge>
              </div>
              <h3 className="mt-3 text-lg font-extrabold tracking-tight text-ink-900">
                {card.exam.name}
              </h3>
              <p {...L} className={cls("mt-1 text-sm text-ink-500")}>
                {card.stageName
                  ? tf(lang, "mocks.stagePattern", { stage: card.stageName })
                  : t(lang, "mocks.weeklyPattern")}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {card.sections.map((s) => (
                  <span key={s.name} className="chip bg-ink-50 text-ink-600">
                    {s.name} · {s.questions}
                  </span>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-ink-100 pt-4 text-center">
                <div>
                  <p className="text-base font-extrabold text-ink-900">{card.totalQuestions}</p>
                  <p {...L} className={cls("text-[11px] text-ink-400")}>
                    {t(lang, "mocks.questions")}
                  </p>
                </div>
                <div>
                  <p className="text-base font-extrabold text-ink-900">{card.durationMinutes}</p>
                  <p {...L} className={cls("text-[11px] text-ink-400")}>
                    {t(lang, "mocks.minutes")}
                  </p>
                </div>
                <div>
                  <p
                    className={
                      card.negativeMarking > 0
                        ? "text-base font-extrabold text-rose-600"
                        : "text-base font-extrabold text-emerald-600"
                    }
                  >
                    {card.negativeMarking > 0
                      ? `−${card.negativeMarking}`
                      : t(lang, "mocks.none")}
                  </p>
                  <p {...L} className={cls("text-[11px] text-ink-400")}>
                    {t(lang, "mocks.negative")}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs font-medium text-ink-500">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="shrink-0">
                  <path d="M12 8v4l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
                {card.isCurrent ? (
                  <span {...L} className={cls("")}>
                    {closesBefore}
                    <Countdown targetIso={card.closesAt} closedLabel={t(lang, "common.closed")} />
                    {closesAfter}
                  </span>
                ) : (
                  <span {...L} className={cls("")}>
                    {t(lang, "mocks.nextBuild")}
                  </span>
                )}
              </div>

              <div className="mt-4">
                {card.testId ? (
                  card.attempt?.status === "SUBMITTED" ? (
                    <Link href={`/attempts/${card.attempt.id}/result`} className="btn-secondary w-full">
                      {t(lang, "today.reviewResult")}
                    </Link>
                  ) : card.attempt?.status === "IN_PROGRESS" ? (
                    // An open attempt exists: send them back into it instead of inviting a fresh one.
                    <Link href={`/attempts/${card.attempt.id}`} className="btn-primary w-full">
                      {t(lang, "mocks.resumeTest")}
                    </Link>
                  ) : user ? (
                    <StartTestButton testId={card.testId} lang={lang} />
                  ) : (
                    <Link href="/login?next=/mocks" className="btn-primary w-full">
                      {t(lang, "today.loginToStart")}
                    </Link>
                  )
                ) : (
                  <Link href={`/exams/${card.exam.slug}`} className="btn-secondary w-full">
                    {t(lang, "mocks.practiseExam")}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <section className="mt-12">
        <h2 {...L} className={cls("mb-4 text-xl font-extrabold tracking-tight text-ink-900")}>
          {t(lang, "mocks.pastResults")}
        </h2>
        {past.length === 0 ? (
          <p {...L} className={cls("text-sm text-ink-500")}>
            {user ? t(lang, "mocks.pastEmpty") : t(lang, "mocks.pastEmptyAnon")}
          </p>
        ) : (
          <div className="card divide-y divide-ink-100 overflow-hidden">
            {past.map((p) => (
              <Link
                key={p.attemptId}
                href={`/attempts/${p.attemptId}/result`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-ink-50/60"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink-900">{p.title}</p>
                  <p className="mt-0.5 text-xs text-ink-400">
                    {p.examShortName}
                    {p.isoWeek ? ` · ${tf(lang, "mocks.isoWeek", { week: p.isoWeek })}` : ""}
                    {p.submittedAt ? ` · ${formatDateTime(p.submittedAt)}` : ""}
                  </p>
                </div>
                <span className="text-sm font-semibold text-ink-700">
                  {p.score}/{p.maxScore}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
