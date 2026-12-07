/**
 * List users who will lose a streak today, without sending anything.
 *
 *   npx tsx scripts/notify-streak.ts            # dry run (default)
 *   npx tsx scripts/notify-streak.ts --send     # reserved; no sending yet
 *
 * "Will lose a streak today" = has a current streak > 0 and last active
 * yesterday (UTC) — if they don't practise before midnight, it resets to 1.
 * This task only produces the query and a dry-run report; email delivery is a
 * follow-up.
 */
import { PrismaClient } from "@prisma/client";
import { addDays, utcDayStart } from "../src/lib/engagement-pure";

const prisma = new PrismaClient();

async function main() {
  const dryRun = !process.argv.includes("--send");
  const today = utcDayStart(new Date());
  const yesterday = addDays(today, -1);

  const atRisk = await prisma.userStreak.findMany({
    where: {
      currentDays: { gt: 0 },
      lastActiveDate: { gte: yesterday, lt: today },
    },
    orderBy: { currentDays: "desc" },
    take: 5_000,
    select: {
      currentDays: true,
      longestDays: true,
      lastActiveDate: true,
      user: { select: { id: true, name: true, email: true } },
    },
  });

  console.log(
    `${dryRun ? "[dry-run] " : ""}Users who will lose a streak today: ${atRisk.length}`
  );
  for (const row of atRisk) {
    console.log(
      `  ${row.user.email} — ${row.currentDays}-day streak (best ${row.longestDays}), last active ${row.lastActiveDate?.toISOString().slice(0, 10) ?? "never"}`
    );
  }

  if (!dryRun) {
    console.log(
      "Sending is not implemented in this task. Wire an email provider here " +
        "and iterate the rows above; nothing was sent."
    );
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
