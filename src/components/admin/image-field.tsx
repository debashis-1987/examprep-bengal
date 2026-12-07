"use client";

import { useRef, useState } from "react";

const ACCEPT = "image/png,image/jpeg,image/webp,image/gif";

export function ImageField({ defaultValue = "" }: { defaultValue?: string }) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Upload failed");
      setUrl(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <label className="label" htmlFor="imageUrl">Question image (optional)</label>

      {url ? (
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-ink-200 bg-white p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt="Question figure preview"
            className="h-16 w-auto rounded-lg object-contain"
          />
          <code className="min-w-0 flex-1 truncate text-xs text-ink-500">{url}</code>
          <button
            type="button"
            onClick={() => setUrl("")}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            Remove
          </button>
        </div>
      ) : null}

      <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
        <input
          id="imageUrl"
          name="imageUrl"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="input"
          placeholder="/questions/diagram.svg or https://…"
        />
        <label className="btn-secondary cursor-pointer justify-center">
          {busy ? "Uploading…" : "Upload image"}
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
            }}
          />
        </label>
      </div>

      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
      <p className="mt-1 text-xs text-ink-400">
        Stored under <code>public/questions/</code>. PNG, JPEG, WebP or GIF up to 5 MB, or paste a URL.
      </p>
    </div>
  );
}
