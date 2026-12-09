import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

/**
 * What the file actually is, from its first bytes.
 *
 * `file.type` is whatever the client put in the multipart header, so trusting it means an HTML or
 * SVG payload labelled `image/png` gets written into the public directory. The extension used on
 * disk comes from this sniff, never from the client.
 */
function sniffImage(buf: Buffer): string | null {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  const head = buf.subarray(0, 6).toString("ascii");
  if (head === "GIF87a" || head === "GIF89a") {
    return "image/gif";
  }
  return null;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart/form-data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "Missing file field" }, { status: 400 });
  }

  if (!file.type || !EXTENSIONS[file.type]) {
    return NextResponse.json(
      { error: "Unsupported image type. Use PNG, JPEG, WebP or GIF." },
      { status: 415 }
    );
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image must be 5 MB or smaller" }, { status: 413 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffImage(bytes);
  if (!sniffed) {
    return NextResponse.json(
      { error: "That file is not a PNG, JPEG, WebP or GIF image." },
      { status: 415 }
    );
  }
  if (file.type && sniffed !== file.type) {
    // A mismatch is not worth guessing about: the bytes and the label must agree.
    return NextResponse.json(
      { error: `File claims ${file.type} but its bytes are ${sniffed}.` },
      { status: 415 }
    );
  }
  const ext = EXTENSIONS[sniffed]!;

  // Serverless deployments (Vercel) have a read-only bundle: a write would either fail or vanish
  // with the instance. Refuse explicitly instead of storing a URL that 404s tomorrow.
  if (process.env.VERCEL || process.env.UPLOADS_DISABLED === "1") {
    return NextResponse.json(
      {
        error:
          "Image uploads need a writable disk or object storage. This deployment is read-only; " +
          "add the image to public/questions in the repo, or set BLOB_READ_WRITE_TOKEN.",
      },
      { status: 501 }
    );
  }

  const dir = path.join(process.cwd(), "public", "questions");
  await mkdir(dir, { recursive: true });

  const name = `${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
  await writeFile(path.join(dir, name), bytes);

  return NextResponse.json({ url: `/questions/${name}` });
}
