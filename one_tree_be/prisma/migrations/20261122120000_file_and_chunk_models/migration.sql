CREATE TYPE "FileStatus" AS ENUM ('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED');

CREATE TABLE "files" (
    "id" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "cloudUrl" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER,
    "status" "FileStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "chunks" (
    "id" TEXT NOT NULL,
    "fileId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chunks_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "files"
ADD CONSTRAINT "files_nodeId_fkey"
FOREIGN KEY ("nodeId") REFERENCES "nodes"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "chunks"
ADD CONSTRAINT "chunks_fileId_fkey"
FOREIGN KEY ("fileId") REFERENCES "files"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
