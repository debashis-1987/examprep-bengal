import { InfoPage } from "@/components/info-page";
import { INFO_PAGES } from "@/data/info-pages";
import { JsonLd, faqJsonLd } from "@/components/json-ld";
import { getLang } from "@/lib/lang";
import { withCanonical } from "@/lib/seo";


export async function generateMetadata() {
  const lang = await getLang();
  const page = INFO_PAGES.faq;
  return withCanonical({
    title: lang === "bn" ? page.titleBn : page.title,
    description: lang === "bn" ? page.introBn : page.intro,
  }, "/faq");
}

export default async function Page() {
  const lang = await getLang();
  const page = INFO_PAGES.faq;
  // The rendered FAQ headings are the questions; each section's first paragraph is the answer.
  const items = page.sections.map((s) => ({
    q: lang === "bn" ? s.headingBn : s.heading,
    a: (lang === "bn" && s.bodyBn[0]) || s.body[0] || "",
  }));
  return (
    <>
      <JsonLd data={faqJsonLd(items)} />
      <InfoPage slug="faq" />
    </>
  );
}
