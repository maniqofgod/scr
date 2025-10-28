/*
  Warnings:

  - Added the required column `iv` to the `ClientSecret` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ClientSecret" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "clientSecret" TEXT NOT NULL,
    "iv" TEXT NOT NULL,
    "redirectUri" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_ClientSecret" ("clientId", "clientSecret", "createdAt", "id", "isActive", "name", "platform", "redirectUri", "updatedAt") SELECT "clientId", "clientSecret", "createdAt", "id", "isActive", "name", "platform", "redirectUri", "updatedAt" FROM "ClientSecret";
DROP TABLE "ClientSecret";
ALTER TABLE "new_ClientSecret" RENAME TO "ClientSecret";
CREATE UNIQUE INDEX "ClientSecret_platform_clientId_key" ON "ClientSecret"("platform", "clientId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
