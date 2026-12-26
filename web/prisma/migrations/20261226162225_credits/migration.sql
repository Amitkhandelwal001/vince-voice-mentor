-- CreateEnum
CREATE TYPE "CallEnd" AS ENUM ('HUNG_UP', 'NO_CREDITS', 'REPLACED', 'ERROR');

-- CreateEnum
CREATE TYPE "CreditReason" AS ENUM ('SIGNUP_BONUS', 'VOICE_MINUTE', 'ADMIN_GRANT', 'PURCHASE');

-- AlterTable
ALTER TABLE "users" DROP COLUMN "voice_seconds";

-- CreateTable
CREATE TABLE "voice_sessions" (
    "id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "room_name" TEXT NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ(3),
    "end_reason" "CallEnd",
    "minutes_charged" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "voice_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_ledger" (
    "id" BIGSERIAL NOT NULL,
    "user_id" TEXT NOT NULL,
    "change" INTEGER NOT NULL,
    "reason" "CreditReason" NOT NULL,
    "session_id" UUID,
    "unique_key" TEXT NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "voice_sessions_room_name_key" ON "voice_sessions"("room_name");

-- CreateIndex
CREATE INDEX "voice_sessions_user_id_started_at_idx" ON "voice_sessions"("user_id", "started_at");

-- CreateIndex
CREATE UNIQUE INDEX "credit_ledger_unique_key_key" ON "credit_ledger"("unique_key");

-- CreateIndex
CREATE INDEX "credit_ledger_user_id_idx" ON "credit_ledger"("user_id");

-- AddForeignKey
ALTER TABLE "voice_sessions" ADD CONSTRAINT "voice_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "voice_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- The rules below can't be written in schema.prisma.

ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_change_not_zero" CHECK ("change" <> 0);
ALTER TABLE "voice_sessions" ADD CONSTRAINT "voice_sessions_minutes_not_negative" CHECK ("minutes_charged" >= 0);

-- Append-only: refuse to change or remove an entry.
CREATE FUNCTION "credit_ledger_is_append_only"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'credit_ledger is append-only: add a new entry instead';
END;
$$;
CREATE TRIGGER "credit_ledger_append_only"
  BEFORE UPDATE OR DELETE ON "credit_ledger"
  FOR EACH ROW EXECUTE FUNCTION "credit_ledger_is_append_only"();

-- Users who signed up before credits existed get the same welcome minutes.
INSERT INTO "credit_ledger" ("user_id", "change", "reason", "unique_key")
SELECT "id", 10, 'SIGNUP_BONUS', 'signup:' || "id" FROM "users";
