-- When someone is away: whole days, or a few hours of one day (short leave).
ALTER TYPE "subject" ADD VALUE 'leave';
CREATE TABLE "leaves" (
    "id" UUID NOT NULL,
    "who_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "start_time" TIME(0),
    "end_time" TIME(0),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leaves_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "leaves_dates" CHECK ("end_date" >= "start_date"),
    CONSTRAINT "leaves_times" CHECK (("start_time" IS NULL AND "end_time" IS NULL) OR ("start_time" IS NOT NULL AND "end_time" IS NOT NULL AND "end_time" > "start_time" AND "start_date" = "end_date"))
);
CREATE INDEX "leaves_who_id_idx" ON "leaves"("who_id");
CREATE INDEX "leaves_end_date_idx" ON "leaves"("end_date");
ALTER TABLE "leaves" ADD CONSTRAINT "leaves_who_id_fkey" FOREIGN KEY ("who_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
