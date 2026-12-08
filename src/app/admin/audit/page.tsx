import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Admin · Audit log" };
export const dynamic = "force-dynamic";

const TONE: Record<string, string> = {
  DELETE: "text-rose-600",
  UNPUBLISH: "text-amber-700",
  HIDE: "text-rose-600",
};

function tone(action: string) {
  for (const [needle, cls] of Object.entries(TONE)) {
    if (action.includes(needle)) return cls;
  }
  return "text-ink-700";
}

/** Every admin mutation, newest first. Read-only by design: an audit trail you can edit is not one. */
export default async function AdminAuditPage() {
  await requireAdminPage();

  const entries = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Audit log</h1>
        <p className="mt-1 text-sm text-ink-500">
          Last 100 admin changes: who, what, and which record. Append-only — there is no edit or delete here.
        </p>
      </header>

      {entries.length === 0 ? (
        <p className="rounded-xl bg-white p-5 text-sm text-ink-500 ring-1 ring-ink-200">
          Nothing recorded yet. Rows appear as soon as an admin changes a question, test, note or digest.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl bg-white ring-1 ring-ink-200">
          <table className="w-full text-sm">
            <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-400">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Record</th>
                <th className="px-4 py-3">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {entries.map((e) => (
                <tr key={e.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-ink-500">{formatDate(e.createdAt)}</td>
                  <td className="px-4 py-2.5 text-xs text-ink-600">{e.actorEmail}</td>
                  <td className={`px-4 py-2.5 text-xs font-semibold ${tone(e.action)}`}>{e.action}</td>
                  <td className="px-4 py-2.5 text-xs text-ink-500">
                    {e.entity}
                    <span className="ml-1 font-mono text-[11px] text-ink-400">{e.entityId.slice(0, 10)}</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-ink-600">
                    <span className="line-clamp-2">{e.detail ?? "—"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
