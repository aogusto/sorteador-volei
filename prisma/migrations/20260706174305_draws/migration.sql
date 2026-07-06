-- CreateTable
CREATE TABLE "Draw" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tamanhoTime" INTEGER NOT NULL,
    "resultado" JSONB NOT NULL,

    CONSTRAINT "Draw_pkey" PRIMARY KEY ("id")
);
