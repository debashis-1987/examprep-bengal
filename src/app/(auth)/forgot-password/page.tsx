import Link from "next/link";
import { getLang } from "@/lib/lang";
import { ForgotPasswordForm } from "@/components/account-forms";
import { cn } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

export const metadata = {
  // A login form has nothing to offer a search result.
  robots: { index: false, follow: false }, title: "Reset password" };

export default async function ForgotPasswordPage() {
  const lang = await getLang();
  const L = textLangProps(lang);
  return (
    <div className="w-full max-w-md">
      <div className="card p-7 sm:p-8">
        <h1 {...L} className={cn(L.className, "text-2xl font-extrabold tracking-tight text-ink-900")}>
          {t(lang, "auth.forgotTitle")}
        </h1>
        <p {...L} className={cn(L.className, "mt-1.5 text-sm text-ink-500")}>
          {t(lang, "auth.forgotSubtitle")}
        </p>
        <div className="mt-6">
          <ForgotPasswordForm lang={lang} />
        </div>
      </div>
    </div>
  );
}
