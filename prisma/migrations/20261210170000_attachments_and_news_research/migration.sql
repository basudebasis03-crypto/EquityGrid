-- Additive migration for UploadedFile, FileExtraction, and NewsResearch (preserves all existing tables and data)

CREATE TABLE IF NOT EXISTS "UploadedFile" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "sessionId" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'DOCUMENT',
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storagePath" TEXT NOT NULL,
    "sha256" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UploadedFile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "FileExtraction" (
    "id" TEXT NOT NULL,
    "fileId" TEXT NOT NULL,
    "extractionType" TEXT NOT NULL DEFAULT 'TEXT',
    "pageCount" INTEGER,
    "sheetNamesJson" JSONB,
    "tablesJson" JSONB,
    "extractedText" TEXT NOT NULL,
    "ocrUsed" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FileExtraction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "NewsResearch" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "originalUrl" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "category" TEXT NOT NULL,
    "verificationNote" TEXT NOT NULL,
    "sectionsJson" JSONB NOT NULL,
    "sourcesJson" JSONB,
    "isAiGenerated" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NewsResearch_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "UploadedFile_userId_createdAt_idx" ON "UploadedFile"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "UploadedFile_sessionId_idx" ON "UploadedFile"("sessionId");
CREATE INDEX IF NOT EXISTS "FileExtraction_fileId_idx" ON "FileExtraction"("fileId");
CREATE UNIQUE INDEX IF NOT EXISTS "NewsResearch_articleId_key" ON "NewsResearch"("articleId");
CREATE INDEX IF NOT EXISTS "NewsResearch_articleId_idx" ON "NewsResearch"("articleId");

DO $$ BEGIN
  ALTER TABLE "UploadedFile" ADD CONSTRAINT "UploadedFile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "FileExtraction" ADD CONSTRAINT "FileExtraction_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "UploadedFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
