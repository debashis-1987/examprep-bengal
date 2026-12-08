import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

/**
 * Record one admin mutation.
 *
 * Fire-and-forget by design: a broken audit write must never lose the edit the admin just made, so
 * failures are swallowed after being logged. Callers have already run `requireAdmin()`.
 */
export async function audit(
  action: string,
  entity: string,
  entityId: string,
  detail?: string
): Promise<void> {
  try {
    const user = await getCurrentUser();
    await prisma.auditLog.create({
      data: {
        actorId: user?.id ?? null,
        actorEmail: user?.email ?? "unknown",
        action,
        entity,
        entityId,
        detail: detail ? detail.slice(0, 500) : null,
      },
    });
  } catch (error) {
    console.error("audit write failed", action, entity, entityId, error);
  }
}
