-- CreateTable
CREATE TABLE "Plant" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "scientific" TEXT NOT NULL,
    "common" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PlantAlias" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "value" TEXT NOT NULL,
    "plantId" INTEGER NOT NULL,
    CONSTRAINT "PlantAlias_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "Plant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Problem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "severity" INTEGER NOT NULL DEFAULT 1
);

-- CreateTable
CREATE TABLE "Recommendation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "problemId" INTEGER NOT NULL,
    CONSTRAINT "Recommendation_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RecommendationStep" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "text" TEXT NOT NULL,
    "recommendationId" INTEGER NOT NULL,
    CONSTRAINT "RecommendationStep_recommendationId_fkey" FOREIGN KEY ("recommendationId") REFERENCES "Recommendation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Detection" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "imagePath" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "identifiedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "plantId" INTEGER,
    CONSTRAINT "Detection_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "Plant" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlantProblem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "plantId" INTEGER NOT NULL,
    "problemId" INTEGER NOT NULL,
    CONSTRAINT "PlantProblem_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "Plant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PlantProblem_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DetectionProblem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "detectionId" INTEGER NOT NULL,
    "problemId" INTEGER NOT NULL,
    "confidence" REAL NOT NULL DEFAULT 0,
    CONSTRAINT "DetectionProblem_detectionId_fkey" FOREIGN KEY ("detectionId") REFERENCES "Detection" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DetectionProblem_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "Problem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Plant_scientific_idx" ON "Plant"("scientific");

-- CreateIndex
CREATE UNIQUE INDEX "PlantAlias_plantId_value_key" ON "PlantAlias"("plantId", "value");

-- CreateIndex
CREATE UNIQUE INDEX "Problem_key_key" ON "Problem"("key");

-- CreateIndex
CREATE INDEX "Problem_key_idx" ON "Problem"("key");

-- CreateIndex
CREATE INDEX "RecommendationStep_recommendationId_order_idx" ON "RecommendationStep"("recommendationId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "PlantProblem_plantId_problemId_key" ON "PlantProblem"("plantId", "problemId");

-- CreateIndex
CREATE UNIQUE INDEX "DetectionProblem_detectionId_problemId_key" ON "DetectionProblem"("detectionId", "problemId");
