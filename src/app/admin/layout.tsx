import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { logoutAction } from "@/app/actions/auth";

const nav = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/questions", label: "Questions" },
  { href: "/admin/tests", label: "Mock tests" },
  { href: "/admin/notes", label: "Notes" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/current-affairs", label: "Current affairs" },
  { href: "/admin/audit", label: "Audit log" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="border-b border-ink-200 bg-white">
        <div className="container-page flex h-16 items-center justify-between">
          <div className="flex items-center gap-6">
            <Logo />
            <span className="hidden rounded-full bg-ink-900 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white sm:inline">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="btn-ghost">Exit admin</Link>
            <form action={logoutAction}>
              <button type="submit" className="btn-secondary">Log out</button>
            </form>
          </div>
        </div>
      </header>

      <div className="container-page grid gap-8 py-8 lg:grid-cols-[13rem_1fr]">
        <aside>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-600 transition hover:bg-white hover:text-ink-900 hover:shadow-card"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
