CREATE TABLE "ActionThrottle" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "key" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "ActionThrottle_key_createdAt_idx" ON "ActionThrottle"("key", "createdAt");
