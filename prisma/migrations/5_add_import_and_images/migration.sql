-- AlterTable
ALTER TABLE "Question" ADD COLUMN "imageUrl" TEXT;
ALTER TABLE "Question" ADD COLUMN "sourceRef" TEXT;
ALTER TABLE "Question" ADD COLUMN "stemHash" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Question_stemHash_key" ON "Question"("stemHash");

-- CreateTable
CREATE TABLE "ImportBatch" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tokenLabel" TEXT NOT NULL,
    "total" INTEGER NOT NULL,
    "inserted" INTEGER NOT NULL,
    "skipped" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
