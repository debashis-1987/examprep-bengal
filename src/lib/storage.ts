import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

/**
 * Question images have two homes.
 *
 * On a VPS the app owns a Docker volume under `public/questions` and writes there — simple, fast,
 * no third party. On Vercel the bundle is read-only, so the bytes go to S3-compatible object
 * storage (Neon Object Storage works, so does R2/S3/MinIO). The public URL stays `/questions/<name>`
 * either way: the route handler reads the disk first and falls back to a server-side GetObject, so
 * an object store never needs to be public and no CORS is involved.
 *
 * Configure with:
 *   S3_ENDPOINT=https://…storage.neon.tech
 *   S3_BUCKET=upload
 *   S3_REGION=ap-southeast-1
 *   S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY
 */

export const UPLOAD_DIR = path.join(process.cwd(), "public", "questions");

const config = () => {
  const endpoint = process.env.S3_ENDPOINT?.trim();
  const bucket = process.env.S3_BUCKET?.trim();
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    endpoint,
    bucket,
    region: process.env.S3_REGION?.trim() || "auto",
    accessKeyId,
    secretAccessKey,
  };
};

export const objectStorage = () => config() !== null;

export async function putImage(name: string, bytes: Uint8Array, contentType: string): Promise<void> {
  const cfg = config();
  if (!cfg) {
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, name), bytes);
    return;
  }
  const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
  const client = new S3Client({
    endpoint: cfg.endpoint,
    region: cfg.region,
    forcePathStyle: true,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
  });
  await client.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: `questions/${name}`,
      Body: bytes,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );
}

/** Bytes for `/questions/<name>`, or null when neither the disk nor the bucket has them. */
export async function readImage(name: string): Promise<Uint8Array | null> {
  try {
    return new Uint8Array(await readFile(path.join(UPLOAD_DIR, name)));
  } catch {
    // fall through to object storage
  }
  const cfg = config();
  if (!cfg) return null;
  try {
    const { S3Client, GetObjectCommand } = await import("@aws-sdk/client-s3");
    const client = new S3Client({
      endpoint: cfg.endpoint,
      region: cfg.region,
      forcePathStyle: true,
      credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    });
    const res = await client.send(new GetObjectCommand({ Bucket: cfg.bucket, Key: `questions/${name}` }));
    if (!res.Body) return null;
    return new Uint8Array(await res.Body.transformToByteArray());
  } catch {
    return null;
  }
}
