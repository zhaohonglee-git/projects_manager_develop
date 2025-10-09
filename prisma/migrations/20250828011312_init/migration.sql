-- CreateEnum
CREATE TYPE "public"."UserRole" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "public"."ProjectStatus" AS ENUM ('LV1', 'LV2', 'LV3', 'LV4', 'LV5', 'LV6', 'LV7', 'LV8', 'LV9');

-- CreateEnum
CREATE TYPE "public"."Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "public"."ProjectOwnership" AS ENUM ('EQUIPMENT_SALES', 'OPERATION', 'INDUSTRY_SERVICE');

-- CreateEnum
CREATE TYPE "public"."ProjectCategory" AS ENUM ('INACTIVE', 'ACTIVE', 'KEY', 'CLOSED');

-- CreateTable
CREATE TABLE "public"."users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "name" TEXT,
    "avatar" TEXT,
    "password" TEXT NOT NULL,
    "role" "public"."UserRole" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."projects" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "public"."ProjectStatus" NOT NULL DEFAULT 'LV2',
    "priority" "public"."Priority" NOT NULL DEFAULT 'MEDIUM',
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "budget" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "projectIntro" TEXT,
    "supportTime" TEXT,
    "projectOwnership" "public"."ProjectOwnership",
    "projectManagerId" TEXT,
    "marketStaff" TEXT,
    "contractAmount" DOUBLE PRECISION,
    "materialCost" DOUBLE PRECISION,
    "deliveryCost" DOUBLE PRECISION,
    "grossProfit" DOUBLE PRECISION,
    "grossProfitRate" DOUBLE PRECISION,
    "milestones" JSONB,
    "weeklyWork" TEXT,
    "nextWeekPlan" TEXT,
    "weeklyWorkLastEditedAt" TIMESTAMP(3),
    "nextWeekPlanLastEditedAt" TIMESTAMP(3),
    "firstStageTeam" JSONB,
    "secondStageTeam" JSONB,
    "thirdStageTeam" JSONB,
    "category" "public"."ProjectCategory" NOT NULL DEFAULT 'ACTIVE',
    "ownerId" TEXT NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "public"."users"("username");

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_projectManagerId_fkey" FOREIGN KEY ("projectManagerId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
