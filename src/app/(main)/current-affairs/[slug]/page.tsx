import Link from "next/link";
import { notFound } from "next/navigation";
import { getCaDigestBySlug } from "@/lib/engagement-queries";
import { Badge } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { CaQuestionList, type CaQuestion } from "@/components/ca-question-list";
import { formatDate } from "@/lib/utils";
import { pickText } from "@/lib/i18n";

export const dynamic = "force-dynamic";

type Headline = { date?: string; title: string; summary?: string };

function parseHeadlines(json: string): Headline[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((h): h is Headline => !!h && typeof h.title === "string")
      .map((h) => ({
        date: typeof h.date === "string" ? h.date : undefined,
        title: h.title,
        summary: typeof h.summary === "string" ? h.summary : undefined,
      }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const data = await getCaDigestBySlug(params.slug);
  return {
    title: data ? data.digest.title : "Current affairs",
    description: data?.digest.summary,
  };
}

export default async function CaDigestPage({ params }: { params: { slug: string } }) {
  const data = await getCaDigestBySlug(params.slug);
  if (!data) notFound();

  const { digest, questions } = data;
  const headlines = parseHeadlines(digest.headlinesJson);

  const linked: CaQuestion[] = questions.map((q) => {
    const text = pickText(q, "en");
    return {
      id: q.id,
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
        <Link href="/current-affairs" className="hover:text-ink-700">Current affairs</Link>
        <span>/</span>
        <span className="font-medium text-ink-600">{formatDate(digest.publishedAt ?? digest.updatedAt)}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
        <article>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sky">Current affairs</Badge>
            <Badge tone="ink">{digest.exam.shortName}</Badge>
            <span className="text-xs font-medium text-ink-400">
              {formatDate(digest.publishedAt ?? digest.updatedAt)}
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
            {digest.title}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-500">{digest.summary}</p>

          <section className="mt-7">
            <h2 className="text-lg font-bold text-ink-900">Top headlines</h2>
            <ol className="mt-3 space-y-3">
              {headlines.map((h, i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-ink-200 bg-white p-4">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-ink-100 text-xs font-bold text-ink-500">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold leading-relaxed text-ink-900">{h.title}</p>
                    {h.summary ? (
                      <p className="mt-1 text-sm leading-relaxed text-ink-500">{h.summary}</p>
                    ) : null}
                    {h.date ? (
                      <p className="mt-1 text-[11px] font-medium text-ink-400">{h.date}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {digest.content ? (
            <section className="card mt-7 p-6 sm:p-8">
              <Markdown content={digest.content} />
            </section>
          ) : null}
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-ink-400">
                Linked quiz
              </h2>
              <span className="text-[11px] text-ink-400">{linked.length} question{linked.length === 1 ? "" : "s"}</span>
            </div>
            <div className="mt-3">
              <CaQuestionList questions={linked} />
            </div>
          </div>

          <Link href="/today" className="block rounded-2xl border border-brand-100 bg-brand-50/60 p-5 transition hover:bg-brand-50">
            <p className="text-sm font-bold text-brand-800">Keep the streak going</p>
            <p className="mt-1.5 text-sm leading-relaxed text-brand-900/70">
              Take today’s 10-question quiz for your exam.
            </p>
            <span className="mt-3 inline-block text-sm font-semibold text-brand-700">Go to today’s quiz →</span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
