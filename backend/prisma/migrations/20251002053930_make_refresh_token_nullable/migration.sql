-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_YouTubeAccount" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "accountName" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenExpiry" DATETIME,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isValid" BOOLEAN,
    "lastValidated" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "YouTubeAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_YouTubeAccount" ("accessToken", "accountName", "createdAt", "id", "isActive", "isValid", "lastValidated", "refreshToken", "tokenExpiry", "updatedAt", "userId") SELECT "accessToken", "accountName", "createdAt", "id", "isActive", "isValid", "lastValidated", "refreshToken", "tokenExpiry", "updatedAt", "userId" FROM "YouTubeAccount";
DROP TABLE "YouTubeAccount";
ALTER TABLE "new_YouTubeAccount" RENAME TO "YouTubeAccount";
CREATE UNIQUE INDEX "YouTubeAccount_userId_accountName_key" ON "YouTubeAccount"("userId", "accountName");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
