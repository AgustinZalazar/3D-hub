-- CreateTable
CREATE TABLE "Filament" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "brand" TEXT NOT NULL,
    "material" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "colorHex" TEXT,
    "initialWeight" INTEGER NOT NULL,
    "currentWeight" INTEGER NOT NULL,
    "spoolWeight" INTEGER NOT NULL DEFAULT 200,
    "pricePerKg" REAL,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "FilamentProfile" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "filamentId" INTEGER NOT NULL,
    "nozzleTempMin" INTEGER,
    "nozzleTempMax" INTEGER,
    "bedTempMin" INTEGER,
    "bedTempMax" INTEGER,
    "printSpeedMms" INTEGER,
    "fanSpeedPct" INTEGER,
    "retractionMm" REAL,
    "retractionSpeed" INTEGER,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FilamentProfile_filamentId_fkey" FOREIGN KEY ("filamentId") REFERENCES "Filament" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PrintJob" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bambuJobId" TEXT,
    "fileName" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "filamentUsedGrams" INTEGER,
    "durationSeconds" INTEGER,
    "startedAt" DATETIME,
    "finishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pendingDeduction" TEXT,
    "filamentId" INTEGER,
    CONSTRAINT "PrintJob_filamentId_fkey" FOREIGN KEY ("filamentId") REFERENCES "Filament" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Issue" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "code" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "resolvedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "printJobId" INTEGER,
    CONSTRAINT "Issue_printJobId_fkey" FOREIGN KEY ("printJobId") REFERENCES "PrintJob" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PrinterConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ModelTag" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "fileName" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PrinterProfile" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "wattage" REAL NOT NULL DEFAULT 65,
    "kwHPrice" REAL NOT NULL DEFAULT 0,
    "lifeHours" INTEGER NOT NULL DEFAULT 5000,
    "partsPrice" REAL NOT NULL DEFAULT 0,
    "errorMarginPct" REAL NOT NULL DEFAULT 15,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ProductQuote" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "modelFiles" TEXT,
    "filamentsData" TEXT NOT NULL DEFAULT '[]',
    "printHours" REAL NOT NULL DEFAULT 0,
    "printMinutes" REAL NOT NULL DEFAULT 0,
    "printerProfileId" INTEGER,
    "wattage" REAL NOT NULL DEFAULT 65,
    "kwHPrice" REAL NOT NULL DEFAULT 0,
    "lifeHours" INTEGER NOT NULL DEFAULT 5000,
    "partsPrice" REAL NOT NULL DEFAULT 0,
    "errorMarginPct" REAL NOT NULL DEFAULT 15,
    "externalMaterials" TEXT NOT NULL DEFAULT '[]',
    "colorVariants" TEXT,
    "fixedCosts" REAL NOT NULL DEFAULT 0,
    "profitMode" TEXT NOT NULL DEFAULT 'multiplier',
    "profitValue" REAL NOT NULL DEFAULT 4,
    "commissionPct" REAL NOT NULL DEFAULT 0,
    "productionCost" REAL,
    "totalCost" REAL,
    "salePrice" REAL,
    "salePriceWithFee" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProductQuote_printerProfileId_fkey" FOREIGN KEY ("printerProfileId") REFERENCES "PrinterProfile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CatalogItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "photo" TEXT,
    "photos" TEXT,
    "price" REAL,
    "colorVariants" TEXT,
    "wholesalePrice" REAL,
    "wholesaleMinQty" INTEGER,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CatalogItemEntry" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "catalogItemId" INTEGER NOT NULL,
    "quoteId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "CatalogItemEntry_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CatalogItemEntry_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "ProductQuote" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Client" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Sale" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "clientId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'confirmado',
    "items" TEXT NOT NULL DEFAULT '[]',
    "totalAmount" REAL NOT NULL DEFAULT 0,
    "paidAmount" REAL NOT NULL DEFAULT 0,
    "notes" TEXT,
    "deliveredAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Sale_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "FilamentProfile_filamentId_key" ON "FilamentProfile"("filamentId");

-- CreateIndex
CREATE UNIQUE INDEX "PrinterConfig_key_key" ON "PrinterConfig"("key");

-- CreateIndex
CREATE UNIQUE INDEX "ModelTag_fileName_tag_key" ON "ModelTag"("fileName", "tag");

-- CreateIndex
CREATE UNIQUE INDEX "CatalogItemEntry_catalogItemId_quoteId_key" ON "CatalogItemEntry"("catalogItemId", "quoteId");
