-- The table for code checks now counts everything that has a daily limit. Keep its rows.
CREATE TYPE "UseKind" AS ENUM ('REVIEW', 'CHAT');

ALTER TABLE "code_reviews" RENAME TO "daily_uses";
ALTER TABLE "daily_uses" RENAME CONSTRAINT "code_reviews_pkey" TO "daily_uses_pkey";
ALTER TABLE "daily_uses" RENAME CONSTRAINT "code_reviews_user_id_fkey" TO "daily_uses_user_id_fkey";
ALTER SEQUENCE "code_reviews_id_seq" RENAME TO "daily_uses_id_seq";

ALTER TABLE "daily_uses" ADD COLUMN "kind" "UseKind" NOT NULL DEFAULT 'REVIEW';
ALTER TABLE "daily_uses" ALTER COLUMN "kind" DROP DEFAULT;

DROP INDEX "code_reviews_user_id_created_at_idx";
CREATE INDEX "daily_uses_user_id_kind_created_at_idx" ON "daily_uses"("user_id", "kind", "created_at");
