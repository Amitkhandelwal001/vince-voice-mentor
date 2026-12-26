-- CreateTable
CREATE TABLE "code_reviews" (
    "id" BIGSERIAL NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "code_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "code_reviews_user_id_created_at_idx" ON "code_reviews"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "code_reviews" ADD CONSTRAINT "code_reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

