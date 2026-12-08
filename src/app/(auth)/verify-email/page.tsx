import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { consumeToken } from "@/lib/email-tokens";
import { getLang } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { textLangProps } from "@/lib/i18n";
import { t } from "@/lib/ui-strings";

export const metadata = { title: "Verify email" };
export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({ searchParams }: { searchParams: { token?: string } }) {
  const lang = getLang();
  const L = textLangProps(lang);
  const token = typeof searchParams.token === "string" ? searchParams.token : "";
  const userId = token ? await consumeToken(token, "VERIFY") : null;
  if (userId) {
    await prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
  }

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
            userId ? "text-emerald-700" : "text-rose-700"
          )}
        >
          {t(lang, userId ? "auth.verifyOk" : "auth.verifyBad")}
        </p>
        <p className="mt-6">
          <Link href={userId ? "/dashboard" : "/login"} className="font-semibold text-brand-600 hover:text-brand-700">
            {userId ? "Dashboard" : t(lang, "auth.backToLogin")}
          </Link>
        </p>
      </div>
    </div>
  );
}
