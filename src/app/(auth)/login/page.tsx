import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { LoginForm } from "@/components/login-form";
import { cn } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

export const metadata = {
  // A login form has nothing to offer a search result.
  robots: { index: false, follow: false }, title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { reset?: string; next?: string };
}) {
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
          {t(lang, "login.title")}
        </h1>
        <p {...L} className={cn(L.className, "mt-1.5 text-sm text-ink-500")}>
          {t(lang, "login.subtitle")}
        </p>
        {searchParams.reset === "1" ? (
          <p
            {...L}
            className={cn(
              L.className,
              "mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
            )}
          >
            {t(lang, "auth.resetDone")}
          </p>
        ) : null}
        <div className="mt-6">
          <LoginForm lang={lang} next={searchParams.next} />
        </div>
      </div>

      {/* Demo credentials are development-only. Printing them on a public deployment handed
          every visitor an admin login (PR #11 removed the passwords); the block is bilingual. */}
      {process.env.NODE_ENV !== "production" && process.env.SEED_DEMO === "1" ? (
        <div className="mt-4 rounded-xl border border-dashed border-ink-200 bg-white/60 px-4 py-3 text-xs text-ink-500">
          <p {...L} className={cn(L.className, "font-semibold text-ink-600")}>
            {t(lang, "login.demoAccounts")}
          </p>
          <p {...L} className={cn(L.className, "mt-1")}>
            {t(lang, "login.demoStudent")}
          </p>
          <p {...L} className={L.className}>
            {t(lang, "login.demoAdmin")}
          </p>
        </div>
      ) : null}
    </div>
  );
}
