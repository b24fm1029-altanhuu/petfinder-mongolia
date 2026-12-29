-- CreateEnum
CREATE TYPE "Species" AS ENUM ('dog', 'cat');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('lost', 'found');

-- CreateTable
CREATE TABLE "LostPetReport" (
    "id" SERIAL NOT NULL,
    "species" "Species" NOT NULL,
    "description" TEXT NOT NULL,
    "photoUrl" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "lastSeenAt" TIMESTAMP(3) NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'lost',
    "foundAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LostPetReport_pkey" PRIMARY KEY ("id")
);
