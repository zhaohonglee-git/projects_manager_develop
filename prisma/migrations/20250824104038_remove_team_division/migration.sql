/*
  Warnings:

  - You are about to drop the column `teamDivision` on the `projects` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_projects" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'LV2',
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "startDate" DATETIME,
    "endDate" DATETIME,
    "budget" REAL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "projectIntro" TEXT,
    "supportTime" TEXT,
    "projectOwnership" TEXT,
    "projectManagerId" TEXT,
    "marketStaffId" TEXT,
    "contractAmount" REAL,
    "materialCost" REAL,
    "deliveryCost" REAL,
    "grossProfit" REAL,
    "grossProfitRate" REAL,
    "milestones" JSONB,
    "weeklyWork" TEXT,
    "nextWeekPlan" TEXT,
    "ownerId" TEXT NOT NULL,
    CONSTRAINT "projects_projectManagerId_fkey" FOREIGN KEY ("projectManagerId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "projects_marketStaffId_fkey" FOREIGN KEY ("marketStaffId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "projects_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_projects" ("budget", "contractAmount", "createdAt", "deliveryCost", "description", "endDate", "grossProfit", "grossProfitRate", "id", "marketStaffId", "materialCost", "milestones", "name", "nextWeekPlan", "ownerId", "priority", "progress", "projectIntro", "projectManagerId", "projectOwnership", "startDate", "status", "supportTime", "updatedAt", "weeklyWork") SELECT "budget", "contractAmount", "createdAt", "deliveryCost", "description", "endDate", "grossProfit", "grossProfitRate", "id", "marketStaffId", "materialCost", "milestones", "name", "nextWeekPlan", "ownerId", "priority", "progress", "projectIntro", "projectManagerId", "projectOwnership", "startDate", "status", "supportTime", "updatedAt", "weeklyWork" FROM "projects";
DROP TABLE "projects";
ALTER TABLE "new_projects" RENAME TO "projects";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
