import Link from "next/link";
import { redirect } from "next/navigation";
import { getLang } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

export const metadata = { title: "Verify email" };
export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string; bad?: string }> }) {
  const { token: rawToken, bad: rawBad } = await searchParams;
  const lang = await getLang();
  const L = textLangProps(lang);
  // Old links (and anything still pointing at this page) are handed to the route handler, which
  // consumes the token, marks the address verified and signs the candidate in.
  const token = typeof rawToken === "string" ? rawToken : "";
  if (token) redirect(`/api/verify-email?token=${encodeURIComponent(token)}`);
  const bad = rawBad === "1";

  return (
    <div className="w-full max-w-md">
      <div className="card p-7 sm:p-8">
        <h1 {...L} className={cn(L.className, "text-2xl font-extrabold tracking-tight text-ink-900")}>
          {t(lang, "auth.verifyTitle")}
        </h1>
        <p
          {...L}
          className={cn(
            L.className,
            "mt-3 text-sm font-medium",
            bad ? "text-rose-700" : "text-ink-600"
          )}
        >
          {t(lang, bad ? "auth.verifyBad" : "auth.verifyPending")}
        </p>
        <p className="mt-6">
          <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
            {t(lang, "auth.backToLogin")}
          </Link>
        </p>
      </div>
    </div>
  );
}
