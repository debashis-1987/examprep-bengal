import { createHash, randomBytes } from "crypto";
import { prisma } from "./prisma";

/**
 * Single-use email tokens (verify / reset). Only a SHA-256 of the token is stored, so a database
 * read cannot mint a working link. Every token expires and is consumed exactly once.
 *
 * Tokens are also the rate-limit unit: a burst of "send me a link" clicks is capped by counting
 * tokens created for that user in the last window, which needs no extra table.
 */
export const TOKEN_KINDS = ["VERIFY", "RESET"] as const;
export type TokenKind = (typeof TOKEN_KINDS)[number];

const TTL_MINUTES: Record<TokenKind, number> = { VERIFY: 60 * 24, RESET: 60 };
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_WINDOW = 3;

export function hashEmailToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export async function tooManyRequests(userId: string, kind: TokenKind): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MS);
  const count = await prisma.emailToken.count({
    where: { userId, kind, createdAt: { gte: since } },
  });
  return count >= MAX_PER_WINDOW;
}

/** Create a token and return the raw value — the only moment it exists in plain text. */
export async function issueToken(userId: string, kind: TokenKind): Promise<string | null> {
  if (await tooManyRequests(userId, kind)) return null;
  const raw = randomBytes(32).toString("base64url");
  await prisma.emailToken.create({
    data: {
      userId,
      kind,
      tokenHash: hashEmailToken(raw),
      expiresAt: new Date(Date.now() + TTL_MINUTES[kind] * 60 * 1000),
    },
  });
  return raw;
}

/**
 * Consume a token. Returns the userId, or null when the token is unknown, expired, already used,
 * or of the wrong kind. Marking it used and reading it happen in one updateMany so two concurrent
 * clicks cannot both succeed.
 *
 * `replayMinutes` exists because of mail scanners. Outlook/Hotmail Safe Links and corporate filters
 * open every link in a message before the human sees it, which burns a single-use token: the person
 * then clicks and is told their link is invalid while their address is already verified. For VERIFY
 * only — never for RESET — a token whose `usedAt` is inside the window may be presented again, and
 * only if the address really is verified. Reproducing the link from the inbox is no more access than
 * the first click already granted.
 */
export async function consumeToken(
  raw: string,
  kind: TokenKind,
  opts: { replayMinutes?: number } = {}
): Promise<string | null> {
  if (!raw || raw.length < 20) return null;
  const tokenHash = hashEmailToken(raw);
  const row = await prisma.emailToken.findUnique({ where: { tokenHash } });
  if (!row || row.kind !== kind || row.expiresAt < new Date()) return null;

  if (row.usedAt) {
    if (kind !== "VERIFY" || !opts.replayMinutes) return null;
    if (Date.now() - row.usedAt.getTime() > opts.replayMinutes * 60_000) return null;
    const user = await prisma.user.findUnique({
      where: { id: row.userId },
      select: { emailVerifiedAt: true },
    });
    return user?.emailVerifiedAt ? row.userId : null;
  }

  const claimed = await prisma.emailToken.updateMany({
    where: { id: row.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (claimed.count !== 1) return null;
  return row.userId;
}
