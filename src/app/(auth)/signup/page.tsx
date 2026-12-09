import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { SignupForm } from "@/components/signup-form";
import { cn } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

export const metadata = {
  // A login form has nothing to offer a search result.
  robots: { index: false, follow: false }, title: "Create account" };

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  const lang = await getLang();
  const L = textLangProps(lang);

  return (
    <div className="w-full max-w-md">
      <div className="card p-7 sm:p-8">
        <h1
          {...L}
          className={cn(L.className, "text-2xl font-extrabold tracking-tight text-ink-900")}
        >
          {t(lang, "signup.title")}
        </h1>
        <p {...L} className={cn(L.className, "mt-1.5 text-sm text-ink-500")}>
          {t(lang, "signup.subtitle")}
        </p>
        <div className="mt-6">
          <SignupForm lang={lang} />
        </div>
      </div>
    </div>
  );
}
