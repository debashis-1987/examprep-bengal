import Link from "next/link";
import { getLang } from "@/lib/lang";
import { ResetPasswordForm } from "@/components/account-forms";
import { cn } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

export const metadata = {
  // A login form has nothing to offer a search result.
  robots: { index: false, follow: false }, title: "New password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token: rawToken } = await searchParams;
  const lang = await getLang();
  const L = textLangProps(lang);
  const token = typeof rawToken === "string" ? rawToken : "";

  return (
    <div className="w-full max-w-md">
      <div className="card p-7 sm:p-8">
        <h1 {...L} className={cn(L.className, "text-2xl font-extrabold tracking-tight text-ink-900")}>
          {t(lang, "auth.resetTitle")}
        </h1>
        <p {...L} className={cn(L.className, "mt-1.5 text-sm text-ink-500")}>
          {t(lang, "auth.resetSubtitle")}
        </p>
        <div className="mt-6">
          {token ? (
            <ResetPasswordForm lang={lang} token={token} />
          ) : (
            <p {...L} className={cn(L.className, "text-sm font-medium text-rose-700")}>
              {t(lang, "auth.errLinkExpired")}{" "}
              <Link href="/forgot-password" className="font-semibold text-brand-600 hover:text-brand-700">
                {t(lang, "auth.forgotLink")}
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
