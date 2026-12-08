import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getCurrentUser } from "@/lib/auth";
import { getLang } from "@/lib/lang";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, lang] = await Promise.all([getCurrentUser(), getLang()]);
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user} lang={lang} />
      <main className="flex-1">{children}</main>
      <SiteFooter signedIn={Boolean(user)} lang={lang} />
    </div>
  );
}
