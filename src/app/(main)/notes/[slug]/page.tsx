import Link from "next/link";
import { notFound } from "next/navigation";
import { getNoteBySlug } from "@/lib/queries";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { Markdown } from "@/components/markdown";
import { getLang } from "@/lib/lang";
import { textLangProps } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";
import { PrintButton } from "@/components/print-button";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata, siteBase, toIso } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const note = await getNoteBySlug(slug);
  const lang = await getLang();
  if (!note) return { title: "Note", robots: { index: false, follow: false } };
  const title = lang === "bn" && note.titleBn ? note.titleBn : note.title;
  const summary = (lang === "bn" && note.summaryBn ? note.summaryBn : note.summary) ?? undefined;
  return pageMetadata({
    path: `/notes/${note.slug}`,
    title,
    description: summary,
    type: "article",
    modifiedTime: toIso(note.updatedAt),
  });
}

export default async function NoteDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const note = await getNoteBySlug(slug);
  if (!note) notFound();

  const lang = await getLang();
  const L = textLangProps(lang);
  // Bengali body only when a real Bengali body exists - falling back to English text must not
  // carry the Bengali font or the bn lang attribute (screen readers and typography both break).
  const hasBn = lang === "bn" && Boolean(note.contentBn);
  const title = hasBn && note.titleBn ? note.titleBn : note.title;
  const summary = hasBn && note.summaryBn ? note.summaryBn : note.summary;
  const body = hasBn && note.contentBn ? note.contentBn : note.content;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: title,
      description: summary,
      url: `${siteBase()}/notes/${note.slug}`,
      inLanguage: ["en", "bn"],
      learningResourceType: "Study guide",
      educationalLevel: "Competitive exam preparation",
      about: { "@type": "Thing", name: note.subject?.name ?? note.exam.name },
      dateModified: toIso(note.updatedAt),
      isAccessibleForFree: true,
      publisher: { "@type": "Organization", name: "ExamPrep Bengal", url: siteBase() },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Study notes", item: `${siteBase()}/notes` },
        { "@type": "ListItem", position: 2, name: note.exam.shortName, item: `${siteBase()}/exams/${note.exam.slug}` },
        { "@type": "ListItem", position: 3, name: title },
      ],
    },
  ];

  return (
    <div className="container-page py-10">
      {jsonLd.map((data, i) => (
        <JsonLd key={i} data={data} />
      ))}
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-ink-400">
        <Link href="/notes" {...L} className={L.className + " hover:text-ink-700"}>
          {t(lang, "nav.notes")}
        </Link>
        <span>/</span>
        <Link href={`/exams/${note.exam.slug}`} className="hover:text-ink-700">
          {note.exam.shortName}
        </Link>
        <span>/</span>
        <span className="font-medium text-ink-600">{note.subject?.name ?? "General"}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_18rem]">
        <article>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{note.subject?.name ?? "General"}</Badge>
            <Badge tone="ink">{note.exam.shortName}</Badge>
            <span {...L} className={L.className + " text-xs font-medium text-ink-400"}>
              {note.readMinutes} min read · Updated {formatDate(note.updatedAt)}
            </span>
          </div>
          <h1 {...L} className={L.className + " mt-4 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl"}>
            {title}
          </h1>
          <p {...L} className={L.className + " mt-3 text-[15px] leading-relaxed text-ink-500"}>
            {summary}
          </p>
          <div className="mt-4">
            <PrintButton lang={lang} />
          </div>

          <div className="card mt-7 p-6 sm:p-8">
            <div {...L} className={L.className}>
              <Markdown content={body} />
            </div>
          </div>
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
            <p {...L} className={L.className + " text-sm font-bold text-brand-800"}>
              {t(lang, "notes.practiceHeading")}
            </p>
            <p {...L} className={L.className + " mt-1.5 text-sm leading-relaxed text-brand-900/70"}>
              {t(lang, "notes.practiceBody")}
            </p>
            <Link href={`/exams/${note.exam.slug}`} className="btn-primary mt-3 w-full">
              {t(lang, "notes.goToExam")}
            </Link>
          </div>
          <div className="card p-5">
            <p {...L} className={L.className + " text-xs font-bold uppercase tracking-wide text-ink-400"}>
              {t(lang, "notes.examLabel")}
            </p>
            <p className="mt-1.5 text-sm font-semibold text-ink-800">{note.exam.name}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
