-- Kinds of work an admin adds, like Sound or Drone. Removed ones stay, because finished shoots still name them.
CREATE TABLE "works" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "removed_at" TIMESTAMPTZ(3),

    CONSTRAINT "works_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "works_name_key" ON "works" (lower("name")) WHERE "removed_at" IS NULL;
-- A role can work as one of them. Its standard role is then helper, which brings no rights.
ALTER TABLE "titles" ADD COLUMN "work_id" UUID;
ALTER TABLE "titles" ADD CONSTRAINT "titles_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "works"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "titles" ADD CONSTRAINT "titles_work_check" CHECK ("work_id" IS NULL OR "role" = 'helper');
ALTER TABLE "users" ADD COLUMN "also_works" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[];
-- A place on a shoot is a standard job by name, or one of these by id. The type "job" stays, because the site uses it until the new version is up.
ALTER TABLE "shoot_crew" ALTER COLUMN "job" TYPE TEXT USING "job"::text;
