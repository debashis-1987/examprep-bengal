"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type AdminNavItem = { href: string; label: string; exact?: boolean };

/**
 * Admin sidebar. Active state needs the current path, which a server layout cannot read, so the
 * links live in a small client component; the guard and the data stay on the server.
 */
export function AdminNav({ items }: { items: AdminNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
              active
                ? "bg-white text-ink-900 shadow-card ring-1 ring-ink-200"
                : "text-ink-600 hover:bg-white hover:text-ink-900 hover:shadow-card"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
