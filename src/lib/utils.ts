export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

export function formatDate(date: Date | string, lang: "en" | "bn" = "en") {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString(lang === "bn" ? "bn-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string, lang: "en" | "bn" = "en") {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString(lang === "bn" ? "bn-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function percent(value: number, total: number) {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export const CATEGORY_LABEL: Record<string, string> = {
  PSC: "State PSC",
  SSC: "Staff Selection",
  BANKING: "Banking",
  RAILWAY: "Railway",
};

export type CategoryTone = "brand" | "emerald" | "amber" | "sky";

export function categoryTone(category: string): CategoryTone {
  if (category === "BANKING") return "amber";
  if (category === "SSC") return "emerald";
  if (category === "RAILWAY") return "sky";
  return "brand";
}
