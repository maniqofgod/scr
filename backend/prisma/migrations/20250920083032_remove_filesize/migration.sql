/*
  Warnings:

  - You are about to drop the column `filesize` on the `VideoMetadata` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_VideoMetadata" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "url" TEXT NOT NULL,
    "quality" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_VideoMetadata" ("createdAt", "id", "quality", "url") SELECT "createdAt", "id", "quality", "url" FROM "VideoMetadata";
DROP TABLE "VideoMetadata";
ALTER TABLE "new_VideoMetadata" RENAME TO "VideoMetadata";
CREATE UNIQUE INDEX "VideoMetadata_url_quality_key" ON "VideoMetadata"("url", "quality");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
