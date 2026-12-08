/**
 * JSON-LD for search engines.
 *
 * Only facts the page actually shows are emitted — a Course that exists, with the exam's real
 * name and URL. No aggregateRating, no invented student counts: structured data that lies gets a
 * manual action, and there is nothing to gain by inventing numbers here.
 */

type Exam = { name: string; shortName: string; description: string; slug: string };

const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://chakrabortyenterprise.shop").replace(/\/+$/, "");

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // The payload is built from our own data, never user input.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ExamPrep Bengal",
    url: BASE,
    inLanguage: ["en", "bn"],
    description:
      "Free mock tests, study notes and current affairs for WBSSC Group C & D and RRB NTPC, Group D and ALP.",
  };
}

export function examJsonLd(exam: Exam, questionCount: number, testCount: number) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: `${exam.name} preparation`,
    description: exam.description,
    url: `${BASE}/exams/${exam.slug}`,
    inLanguage: ["en", "bn"],
    isAccessibleForFree: true,
    provider: { "@type": "Organization", name: "ExamPrep Bengal", url: BASE },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseWorkload: `${questionCount} practice questions, ${testCount} mock tests`,
    },
  };
}

export function faqJsonLd(items: Array<{ q: string; a: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
