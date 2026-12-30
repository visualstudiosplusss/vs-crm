-- Projects come first now, and shoots belong to one. Every existing shoot gets a project of its own,
-- which takes over its client, proposal, PDFs, stages and tasks. Nothing is dropped before it is copied.
ALTER TYPE "subject" ADD VALUE 'project';
ALTER TYPE "subject" ADD VALUE 'space';
CREATE TYPE "project_step" AS ENUM ('proposal', 'approval', 'shooting', 'editing', 'published');

CREATE TABLE "spaces" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "spaces_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "spaces_name_key" ON "spaces" (lower("name"));
INSERT INTO "spaces" ("id", "name") VALUES (gen_random_uuid(), 'General');

CREATE TABLE "projects" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "client_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "steps" "project_step"[],
    "step" "project_step" NOT NULL,
    "scope" TEXT NOT NULL DEFAULT '',
    "creative_id" UUID,
    "proposal" TEXT NOT NULL DEFAULT '',
    "archived_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "projects_has_steps" CHECK (cardinality("steps") > 0),
    CONSTRAINT "projects_step_is_ticked" CHECK ("step" = 'published' OR "step" = ANY ("steps"))
);

CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "approved" BOOLEAN NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- One project for each shoot. All recorded means it is being edited, and all tasks finished means it is out.
ALTER TABLE "shoots" ADD COLUMN "project_id" UUID;
UPDATE "shoots" SET "project_id" = gen_random_uuid();
INSERT INTO "projects" ("id", "name", "client_id", "space_id", "steps", "step", "creative_id", "proposal", "archived_at", "created_at")
SELECT s."project_id", s."name", s."client_id", (SELECT "id" FROM "spaces"), '{proposal,approval,shooting,editing}',
  (CASE
    WHEN EXISTS (SELECT 1 FROM "tasks" t WHERE t."shoot_id" = s."id")
      AND NOT EXISTS (SELECT 1 FROM "tasks" t JOIN "stages" g ON g."id" = t."stage_id" WHERE t."shoot_id" = s."id" AND NOT g."done") THEN 'published'
    WHEN EXISTS (SELECT 1 FROM "day_logs" l WHERE l."shoot_id" = s."id" AND l."day" >= s."end_date" AND l."ended_at" IS NOT NULL) THEN 'editing'
    ELSE 'shooting'
  END)::"project_step",
  (SELECT c."user_id" FROM "shoot_crew" c WHERE c."shoot_id" = s."id" AND c."job" = 'creative'),
  s."proposal", s."archived_at", s."created_at"
FROM "shoots" s;
ALTER TABLE "shoots" ALTER COLUMN "project_id" SET NOT NULL;

ALTER TABLE "tasks" DROP CONSTRAINT "tasks_stage_id_shoot_id_fkey", DROP CONSTRAINT "tasks_shoot_id_fkey";
ALTER TABLE "stages" DROP CONSTRAINT "stages_shoot_id_fkey";
ALTER TABLE "proposal_files" DROP CONSTRAINT "proposal_files_shoot_id_fkey";
UPDATE "tasks" t SET "shoot_id" = s."project_id" FROM "shoots" s WHERE t."shoot_id" = s."id";
UPDATE "stages" t SET "shoot_id" = s."project_id" FROM "shoots" s WHERE t."shoot_id" = s."id";
UPDATE "proposal_files" t SET "shoot_id" = s."project_id" FROM "shoots" s WHERE t."shoot_id" = s."id";
ALTER TABLE "tasks" RENAME COLUMN "shoot_id" TO "project_id";
ALTER TABLE "stages" RENAME COLUMN "shoot_id" TO "project_id";
ALTER TABLE "proposal_files" RENAME COLUMN "shoot_id" TO "project_id";
ALTER INDEX "tasks_shoot_id_position_idx" RENAME TO "tasks_project_id_position_idx";
ALTER INDEX "stages_shoot_id_position_idx" RENAME TO "stages_project_id_position_idx";
ALTER INDEX "stages_id_shoot_id_key" RENAME TO "stages_id_project_id_key";
ALTER INDEX "proposal_files_shoot_id_idx" RENAME TO "proposal_files_project_id_idx";

-- A board had no columns until it was first used. Now every project has them.
INSERT INTO "stages" ("id", "project_id", "name", "position", "done")
SELECT gen_random_uuid(), p."id", c."name", c."position", c."position" = 5
FROM "projects" p
CROSS JOIN (VALUES ('To do', 0), ('Rough cut', 1), ('Client review', 2), ('Final cut', 3), ('Final approval', 4), ('Published', 5)) AS c ("name", "position")
WHERE NOT EXISTS (SELECT 1 FROM "stages" g WHERE g."project_id" = p."id");

ALTER TABLE "shoots" DROP COLUMN "client_id", DROP COLUMN "proposal";

CREATE INDEX "projects_client_id_idx" ON "projects"("client_id");
CREATE INDEX "projects_space_id_idx" ON "projects"("space_id");
CREATE INDEX "projects_creative_id_idx" ON "projects"("creative_id");
CREATE INDEX "reviews_project_id_created_at_idx" ON "reviews"("project_id", "created_at");
CREATE INDEX "reviews_author_id_idx" ON "reviews"("author_id");
CREATE INDEX "shoots_project_id_idx" ON "shoots"("project_id");

ALTER TABLE "projects" ADD CONSTRAINT "projects_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "projects" ADD CONSTRAINT "projects_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "projects" ADD CONSTRAINT "projects_creative_id_fkey" FOREIGN KEY ("creative_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "shoots" ADD CONSTRAINT "shoots_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "proposal_files" ADD CONSTRAINT "proposal_files_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stages" ADD CONSTRAINT "stages_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_stage_id_project_id_fkey" FOREIGN KEY ("stage_id", "project_id") REFERENCES "stages"("id", "project_id") ON DELETE NO ACTION ON UPDATE CASCADE;
