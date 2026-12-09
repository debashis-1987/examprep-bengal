import { INFO_PAGES, CONTACT_EMAIL, UPDATED } from "@/data/info-pages";
import { getLang } from "@/lib/lang";
import { textLangProps } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { t } from "@/lib/ui-strings";

/**
 * Shared renderer for the static trust pages (about / contact / privacy / terms / faq).
 *
 * Content lives in `src/data/info-pages.ts`; this component only decides which language to show.
 * The Bengali body is used only when it exists, and the lang props follow the text that is
 * actually rendered — an English fallback must not carry the Bengali font.
 */
export async function InfoPage({ slug }: { slug: string }) {
  const page = INFO_PAGES[slug];
  const lang = await getLang();
  const bn = lang === "bn";
  const L = textLangProps(bn ? "bn" : "en");
  const cls = (base: string) => cn(L.className, base);

  return (
    <div className="container-page py-10">
      <article className="mx-auto max-w-3xl">
        <h1 {...L} className={cls("text-3xl font-extrabold tracking-tight text-ink-900")}>
          {bn && page.titleBn ? page.titleBn : page.title}
        </h1>
        <p {...L} className={cls("mt-3 text-[15px] leading-relaxed text-ink-600")}>
          {bn && page.introBn ? page.introBn : page.intro}
        </p>

        <div className="mt-9 space-y-8">
          {page.sections.map((section) => (
            <section key={section.heading}>
              <h2 className={cls("text-lg font-extrabold tracking-tight text-ink-900")} {...L}>
                {bn && section.headingBn ? section.headingBn : section.heading}
              </h2>
              <div className="mt-2 space-y-2">
                {(bn && section.bodyBn.length > 0 ? section.bodyBn : section.body).map((line, i) => (
                  <p key={i} {...L} className={cls("text-[15px] leading-relaxed text-ink-600")}>
                    {line}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <footer
          {...L}
          className={cls("mt-10 border-t border-ink-100 pt-4 text-sm text-ink-400")}
        >
          <p>{t(bn ? "bn" : "en", "info.updated")}: {UPDATED}</p>
          <p className="mt-1">
            {t(bn ? "bn" : "en", "info.contact")}: <a className="text-brand-700 underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        </footer>
      </article>
    </div>
  );
}
