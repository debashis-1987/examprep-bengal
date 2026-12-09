import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getBookmarks } from "@/lib/queries";
import { getLang } from "@/lib/lang";
import { pickText } from "@/lib/i18n";
import { Badge, EmptyState } from "@/components/ui";

export const metadata = { title: "Bookmarked questions" };

export default async function BookmarksPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const lang = await getLang();
  const bookmarks = await getBookmarks(user.id);

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-ink-400">Saved for later</p>
          <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight text-ink-900">
            Bookmarked questions
          </h1>
        </div>
        <Link href="/exams" className="btn-secondary">Browse exams</Link>
      </div>

      <div className="mt-7">
        {bookmarks.length === 0 ? (
          <EmptyState
            title="No bookmarks yet"
            description="Save tricky questions while reviewing test results and they'll appear here."
          />
        ) : (
          <div className="space-y-4">
            {bookmarks.map((b) => {
              const q = b.question;
              const text = pickText(q, lang);
              return (
                <div key={b.id} className="card p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">{q.exam.shortName}</Badge>
                    <Badge tone="ink">{q.subject?.name ?? "General"}</Badge>
                    <Badge tone={q.difficulty === "EASY" ? "emerald" : q.difficulty === "HARD" ? "rose" : "amber"}>
                      {q.difficulty}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm font-semibold leading-relaxed text-ink-900">
                    <span lang={(text?.lang ?? lang) as "en" | "bn"} className={(text?.lang ?? lang) === "bn" ? "bn" : undefined}>
                      {text?.stem}
                    </span>
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {[
                      { key: "A", text: text?.optionA ?? "" },
                      { key: "B", text: text?.optionB ?? "" },
                      { key: "C", text: text?.optionC ?? "" },
                      { key: "D", text: text?.optionD ?? "" },
                    ].map((o) => (
                      <div
                        key={o.key}
                        className={
                          "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm " +
                          (o.key === q.correctOption
                            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                            : "border-ink-200 text-ink-600")
                        }
                      >
                        <span className="grid h-5 w-5 place-items-center rounded-full border border-current/30 text-[11px] font-bold">
                          {o.key}
                        </span>
                        <span lang={(text?.lang ?? lang) as "en" | "bn"} className={(text?.lang ?? lang) === "bn" ? "bn" : undefined}>
                          {o.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
