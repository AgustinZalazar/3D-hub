-- CreateTable
CREATE TABLE "FilamentPriceHistory" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "filamentId" INTEGER NOT NULL,
    "pricePerKg" REAL NOT NULL,
    "recordedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    CONSTRAINT "FilamentPriceHistory_filamentId_fkey" FOREIGN KEY ("filamentId") REFERENCES "Filament" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
