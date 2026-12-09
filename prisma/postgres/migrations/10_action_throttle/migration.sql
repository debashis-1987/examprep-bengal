CREATE TABLE "ActionThrottle" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ActionThrottle_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ActionThrottle_key_createdAt_idx" ON "ActionThrottle"("key", "createdAt");
