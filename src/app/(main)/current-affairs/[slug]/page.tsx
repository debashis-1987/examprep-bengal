import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata, toIso } from "@/lib/seo";
import { getCaDigestBySlug } from "@/lib/engagement-queries";
import { Badge } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { CaQuestionList, type CaQuestion } from "@/components/ca-question-list";
import { cn, formatDate } from "@/lib/utils";
import { pickText, textLangProps } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { t, tf } from "@/lib/ui-strings";

export const dynamic = "force-dynamic";

type Headline = {
  date?: string;
  title: string;
  titleBn?: string;
  summary?: string;
  summaryBn?: string;
  /** Source page the headline was verified against. */
  url?: string;
  source?: string;
};

function parseHeadlines(json: string): Headline[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((h): h is Headline => !!h && typeof h.title === "string")
      .map((h) => ({
        date: typeof h.date === "string" ? h.date : undefined,
        title: h.title,
        titleBn: typeof h.titleBn === "string" ? h.titleBn : undefined,
        summary: typeof h.summary === "string" ? h.summary : undefined,
        summaryBn: typeof h.summaryBn === "string" ? h.summaryBn : undefined,
        url: typeof h.url === "string" && /^https?:\/\//i.test(h.url) ? h.url : undefined,
        source: typeof h.source === "string" ? h.source : undefined,
      }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCaDigestBySlug(slug);
  if (!data) {
    return { title: "Current affairs", robots: { index: false, follow: false } };
  }
  const lang = await getLang();
  // The title follows the row that is actually rendered, not the request.
  const useBn = lang === "bn" && !!data.digest.titleBn;
  const useBnSummary = lang === "bn" && !!data.digest.summaryBn;
  return pageMetadata({
    path: `/current-affairs/${slug}`,
    title: useBn ? (data.digest.titleBn as string) : data.digest.title,
    description: useBnSummary ? (data.digest.summaryBn as string) : data.digest.summary,
    type: "article",
    publishedTime: toIso(data.digest.publishedAt),
  });
}

export default async function CaDigestPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCaDigestBySlug(slug);
  if (!data) notFound();

  const { digest, questions } = data;
  const headlines = parseHeadlines(digest.headlinesJson);
  const lang = await getLang();
  const L = textLangProps(lang);
  const cls = (base: string) => cn(L.className, base);
  // The label follows the row that was actually used, never the request: English stays
  // `lang="en"` when the Bengali field is empty.
  const useBnTitle = lang === "bn" && !!digest.titleBn;
  const useBnSummary = lang === "bn" && !!digest.summaryBn;
  const useBnContent = lang === "bn" && !!digest.contentBn;
  const title = useBnTitle ? (digest.titleBn as string) : digest.title;
  const summary = useBnSummary ? (digest.summaryBn as string) : digest.summary;
  const content = useBnContent ? (digest.contentBn as string) : digest.content;

  const linked: CaQuestion[] = questions.map((q) => {
    const text = pickText(q, lang);
    return {
      id: q.id,
      textLang: text?.lang === "bn" ? "bn" : "en",
      stem: text?.stem ?? "",
      options: [
        { key: "A", text: text?.optionA ?? "" },
        { key: "B", text: text?.optionB ?? "" },
        { key: "C", text: text?.optionC ?? "" },
        { key: "D", text: text?.optionD ?? "" },
      ],
      correctOption: q.correctOption,
      explanation: text?.explanation ?? "",
      subject: q.subject?.name ?? null,
    };
  });

  return (
    <div className="container-page py-10">
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-ink-400">
        <Link href="/current-affairs" className="hover:text-ink-700">
          {t(lang, "ca.title")}
        </Link>
        <span>/</span>
        <span className="font-medium text-ink-600">{formatDate(digest.publishedAt ?? digest.updatedAt)}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
        <article>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sky">{t(lang, "ca.badge")}</Badge>
            <Badge tone="ink">{digest.exam.shortName}</Badge>
            <span className="text-xs font-medium text-ink-400">
              {formatDate(digest.publishedAt ?? digest.updatedAt)}
            </span>
          </div>
          <h1
            lang={useBnTitle ? "bn" : "en"}
            className={`mt-4 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl${useBnTitle ? " bn" : ""}`}
          >
            {title}
          </h1>
          <p
            lang={useBnSummary ? "bn" : "en"}
            className={`mt-3 text-[15px] leading-relaxed text-ink-500${useBnSummary ? " bn" : ""}`}
          >
            {summary}
          </p>

          <section className="mt-7">
            <h2 {...L} className={cls("text-lg font-bold text-ink-900")}>
              {t(lang, "ca.topHeadlines")}
            </h2>
            <ol className="mt-3 space-y-3">
              {headlines.map((h, i) => {
                const bnTitle = lang === "bn" && !!h.titleBn;
                const bnSummary = lang === "bn" && !!h.summaryBn;
                return (
                  <li key={i} className="flex gap-3 rounded-xl border border-ink-200 bg-white p-4">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-ink-100 text-xs font-bold text-ink-500">
                      {i + 1}
                    </span>
                    <div>
                      <p
                        lang={bnTitle ? "bn" : "en"}
                        className={`text-sm font-semibold leading-relaxed text-ink-900${bnTitle ? " bn" : ""}`}
                      >
                        {bnTitle ? h.titleBn : h.title}
                      </p>
                      {(bnSummary ? h.summaryBn : h.summary) ? (
                        <p
                          lang={bnSummary ? "bn" : "en"}
                          className={`mt-1 text-sm leading-relaxed text-ink-500${bnSummary ? " bn" : ""}`}
                        >
                          {bnSummary ? h.summaryBn : h.summary}
                        </p>
                      ) : null}
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-medium text-ink-400">
                        {h.date ? <span>{h.date}</span> : null}
                        {h.url ? (
                          <a
                            href={h.url}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="font-semibold text-brand-600 hover:text-brand-700"
                          >
                            {h.source
                              ? tf(lang, "ca.sourceWith", { source: h.source })
                              : t(lang, "common.source")}{" "}
                            ↗
                          </a>
                        ) : null}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {digest.content ? (
            <section className="card mt-7 p-6 sm:p-8">
              <Markdown content={content} />
            </section>
          ) : null}
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 {...L} className={cls(cn("text-sm font-bold text-ink-400", lang === "bn" ? undefined : "uppercase tracking-wide"))}>
                {t(lang, "ca.linkedQuiz")}
              </h2>
              <span className="text-[11px] text-ink-400">
                {tf(lang, "common.questionsCount", { count: linked.length })}
              </span>
            </div>
            <div className="mt-3">
              <CaQuestionList questions={linked} lang={lang} />
            </div>
          </div>

          <Link href="/today" className="block rounded-2xl border border-brand-100 bg-brand-50/60 p-5 transition hover:bg-brand-50">
            <p {...L} className={cls("text-sm font-bold text-brand-800")}>
              {t(lang, "ca.keepStreak")}
            </p>
            <p {...L} className={cls("mt-1.5 text-sm leading-relaxed text-brand-900/70")}>
              {t(lang, "ca.keepStreakBody")}
            </p>
            <span {...L} className={cls("mt-3 inline-block text-sm font-semibold text-brand-700")}>
              {t(lang, "ca.goToday")}
            </span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
