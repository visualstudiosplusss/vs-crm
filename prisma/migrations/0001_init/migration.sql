-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "role" AS ENUM ('admin', 'manager', 'creative', 'camera', 'helper');

-- CreateEnum
CREATE TYPE "job" AS ENUM ('creative', 'camera', 'helper');

-- CreateEnum
CREATE TYPE "kit_category" AS ENUM ('Camera', 'Lens', 'Light', 'Sound', 'Support', 'Drone');

-- CreateEnum
CREATE TYPE "subject" AS ENUM ('shoot', 'user', 'kit');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "role" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "passwords" (
    "user_id" UUID NOT NULL,
    "hash" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "passwords_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "clients" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "locations" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shoots" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "client_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "moved_from" DATE,
    "call_time" TIME(0) NOT NULL,
    "wrap_time" TIME(0) NOT NULL,
    "proposal" TEXT NOT NULL DEFAULT '',
    "archived_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shoots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shoot_crew" (
    "shoot_id" UUID NOT NULL,
    "job" "job" NOT NULL,
    "user_id" UUID NOT NULL,

    CONSTRAINT "shoot_crew_pkey" PRIMARY KEY ("shoot_id","job")
);

-- CreateTable
CREATE TABLE "kit_items" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "category" "kit_category" NOT NULL,
    "removed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kit_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shoot_kit" (
    "shoot_id" UUID NOT NULL,
    "kit_item_id" UUID NOT NULL,

    CONSTRAINT "shoot_kit_pkey" PRIMARY KEY ("shoot_id","kit_item_id")
);

-- CreateTable
CREATE TABLE "day_logs" (
    "shoot_id" UUID NOT NULL,
    "day" DATE NOT NULL,
    "started_at" TIMESTAMP(0) NOT NULL,
    "ended_at" TIMESTAMP(0),

    CONSTRAINT "day_logs_pkey" PRIMARY KEY ("shoot_id","day")
);

-- CreateTable
CREATE TABLE "proposal_files" (
    "id" UUID NOT NULL,
    "shoot_id" UUID,
    "name" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "uploaded_by" UUID NOT NULL,
    "ready_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "proposal_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "history" (
    "id" BIGSERIAL NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "subject" "subject" NOT NULL,
    "subject_id" UUID NOT NULL,
    "subject_name" TEXT NOT NULL,
    "before" JSONB NOT NULL,
    "after" JSONB NOT NULL,

    CONSTRAINT "history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_limits" (
    "key" TEXT NOT NULL,
    "window_start" TIMESTAMPTZ(3) NOT NULL,
    "count" INTEGER NOT NULL,

    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "shoots_code_key" ON "shoots"("code");

-- CreateIndex
CREATE INDEX "shoots_client_id_idx" ON "shoots"("client_id");

-- CreateIndex
CREATE INDEX "shoots_location_id_idx" ON "shoots"("location_id");

-- CreateIndex
CREATE INDEX "shoots_end_date_start_date_idx" ON "shoots"("end_date", "start_date");

-- CreateIndex
CREATE INDEX "shoot_crew_user_id_idx" ON "shoot_crew"("user_id");

-- CreateIndex
CREATE INDEX "shoot_kit_kit_item_id_idx" ON "shoot_kit"("kit_item_id");

-- CreateIndex
CREATE INDEX "day_logs_day_idx" ON "day_logs"("day");

-- CreateIndex
CREATE INDEX "proposal_files_shoot_id_idx" ON "proposal_files"("shoot_id");

-- CreateIndex
CREATE INDEX "proposal_files_uploaded_by_idx" ON "proposal_files"("uploaded_by");

-- CreateIndex
CREATE INDEX "history_subject_id_at_idx" ON "history"("subject_id", "at");

-- CreateIndex
CREATE INDEX "history_actor_id_at_idx" ON "history"("actor_id", "at");

-- CreateIndex
CREATE INDEX "rate_limits_window_start_idx" ON "rate_limits"("window_start");

-- AddForeignKey
ALTER TABLE "passwords" ADD CONSTRAINT "passwords_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoots" ADD CONSTRAINT "shoots_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoots" ADD CONSTRAINT "shoots_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoot_crew" ADD CONSTRAINT "shoot_crew_shoot_id_fkey" FOREIGN KEY ("shoot_id") REFERENCES "shoots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoot_crew" ADD CONSTRAINT "shoot_crew_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoot_kit" ADD CONSTRAINT "shoot_kit_shoot_id_fkey" FOREIGN KEY ("shoot_id") REFERENCES "shoots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shoot_kit" ADD CONSTRAINT "shoot_kit_kit_item_id_fkey" FOREIGN KEY ("kit_item_id") REFERENCES "kit_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "day_logs" ADD CONSTRAINT "day_logs_shoot_id_fkey" FOREIGN KEY ("shoot_id") REFERENCES "shoots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposal_files" ADD CONSTRAINT "proposal_files_shoot_id_fkey" FOREIGN KEY ("shoot_id") REFERENCES "shoots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposal_files" ADD CONSTRAINT "proposal_files_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "history" ADD CONSTRAINT "history_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Rules Prisma cannot express.
ALTER TABLE "users" ADD CONSTRAINT "users_email_lower_case" CHECK ("email" = lower("email"));
CREATE UNIQUE INDEX "clients_name_key" ON "clients" (lower("name"));
CREATE UNIQUE INDEX "locations_name_key" ON "locations" (lower("name"));
CREATE UNIQUE INDEX "kit_items_name_key" ON "kit_items" (lower("name"));

ALTER TABLE "shoots"
  ADD CONSTRAINT "shoots_dates_in_order" CHECK ("end_date" >= "start_date" AND "end_date" - "start_date" <= 30),
  ADD CONSTRAINT "shoots_times_in_order" CHECK ("wrap_time" > "call_time");

ALTER TABLE "day_logs"
  ADD CONSTRAINT "day_logs_times_in_order" CHECK ("ended_at" >= "started_at"),
  ADD CONSTRAINT "day_logs_times_on_day" CHECK ("started_at"::date = "day");
-- One day runs at a time.
CREATE UNIQUE INDEX "day_logs_one_running" ON "day_logs" ("shoot_id") WHERE "ended_at" IS NULL;

ALTER TABLE "proposal_files" ADD CONSTRAINT "proposal_files_size" CHECK ("size" > 0);

CREATE FUNCTION "history_add_only"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'history can only be added to';
END $$;
CREATE TRIGGER "history_add_only" BEFORE UPDATE OR DELETE ON "history"
  FOR EACH STATEMENT EXECUTE FUNCTION "history_add_only"();
