import { InfoPage } from "@/components/info-page";
import { INFO_PAGES } from "@/data/info-pages";
import { getLang } from "@/lib/lang";
import { withCanonical } from "@/lib/seo";


export async function generateMetadata() {
  const lang = await getLang();
  const page = INFO_PAGES.terms;
  return withCanonical({
    title: lang === "bn" ? page.titleBn : page.title,
    description: lang === "bn" ? page.introBn : page.intro,
  }, "/terms");
}

export default function Page() {
  return <InfoPage slug="terms" />;
}
