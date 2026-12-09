import { InfoPage } from "@/components/info-page";
import { INFO_PAGES } from "@/data/info-pages";
import { getLang } from "@/lib/lang";

export async function generateMetadata() {
  const lang = await getLang();
  const page = INFO_PAGES.contact;
  return {
    title: lang === "bn" ? page.titleBn : page.title,
    description: lang === "bn" ? page.introBn : page.intro,
  };
}

export default function Page() {
  return <InfoPage slug="contact" />;
}
