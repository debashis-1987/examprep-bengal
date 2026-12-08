import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { setDigestPublishedAction, deleteDigestAction } from "@/app/actions/admin";

export const metadata = { title: "Admin · Current affairs" };
export const dynamic = "force-dynamic";

type Headline = { title?: string; url?: string; source?: string };

/**
 * Current-affairs digests are written by the daily cron, so this page only needs to look at them:
 * a wrong or stale digest must be pullable in one click, and there is no editor for a generated
 * body on purpose (the digest carries verbatim headlines with their source links).
 */
export default async function AdminDigestsPage() {
  await requireAdminPage();

  const digests = await prisma.note.findMany({
    where: { kind: "CA_DIGEST" },
    orderBy: { updatedAt: "desc" },
    take: 40,
    select: {
      id: true,
      slug: true,
      title: true,
      publishedAt: true,
      updatedAt: true,
      headlinesJson: true,
      _count: { select: { linkedQuestions: true } },
    },
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Current affairs digests</h1>
        <p className="mt-1 text-sm text-ink-500">
          Written by the 06:45 IST cron. Unpublish pulls it from the site, RSS and sitemap at once.
        </p>
      </header>

      {digests.length === 0 ? (
        <p className="rounded-xl bg-white p-5 text-sm text-ink-500 ring-1 ring-ink-200">No digests yet.</p>
      ) : (
        <div className="overflow-hidden rounded-xl bg-white ring-1 ring-ink-200">
          <table className="w-full text-sm">
            <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-400">
              <tr>
                <th className="px-4 py-3">Digest</th>
                <th className="px-4 py-3">Headlines</th>
                <th className="px-4 py-3">Quiz</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {digests.map((d) => {
                let count = 0;
                let first: Headline | null = null;
                try {
                  const parsed = JSON.parse(d.headlinesJson) as Headline[];
                  count = parsed.length;
                  first = parsed[0] ?? null;
                } catch {
                  count = 0;
                }
                const live = d.publishedAt !== null && d.publishedAt.getTime() <= Date.now();
                return (
                  <tr key={d.id} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink-900">{d.title}</p>
                      <p className="mt-0.5 text-xs text-ink-400">
                        {formatDate(d.updatedAt)} · {d.slug}
                      </p>
                      {first?.title ? (
                        <p className="mt-1 line-clamp-1 max-w-md text-xs text-ink-500">“{first.title}”</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink-700">{count}</td>
                    <td className="px-4 py-3 tabular-nums text-ink-700">{d._count.linkedQuestions}</td>
                    <td className="px-4 py-3">
                      <Badge tone={live ? "emerald" : "ink"}>{live ? "live" : "unpublished"}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {live ? (
                          <Link href={`/current-affairs/${d.slug}`} className="text-xs font-semibold text-brand-700 hover:underline">
                            View
                          </Link>
                        ) : null}
                        <form action={setDigestPublishedAction}>
                          <input type="hidden" name="id" value={d.id} />
                          <input type="hidden" name="publish" value={live ? "0" : "1"} />
                          <button
                            type="submit"
                            className="rounded-md px-2.5 py-1 text-xs font-semibold text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50"
                          >
                            {live ? "Unpublish" : "Publish"}
                          </button>
                        </form>
                        <form action={deleteDigestAction}>
                          <input type="hidden" name="id" value={d.id} />
                          <button
                            type="submit"
                            className="rounded-md px-2.5 py-1 text-xs font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
