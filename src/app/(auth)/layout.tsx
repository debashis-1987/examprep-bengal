import Link from "next/link";
import { Logo } from "@/components/logo";
import { getLang } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const L = textLangProps(lang);
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-ink-200/70 bg-white">
        <div className="container-page flex h-16 items-center justify-between">
          <Logo />
          <Link
            href="/"
            {...L}
            className={cn(
              L.className,
              "text-sm font-medium text-ink-500 hover:text-ink-800"
            )}
          >
            {t(lang, "auth.backHome")}
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-12">
        {children}
      </main>
    </div>
  );
}
