-- CreateEnum
CREATE TYPE "priority" AS ENUM ('urgent', 'high', 'low');

-- AlterEnum
ALTER TYPE "role" ADD VALUE 'editor';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "subject" ADD VALUE 'task';
ALTER TYPE "subject" ADD VALUE 'title';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "title_id" UUID;

-- CreateTable
CREATE TABLE "titles" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "role" "role" NOT NULL,

    CONSTRAINT "titles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stages" (
    "id" UUID NOT NULL,
    "shoot_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" UUID NOT NULL,
    "shoot_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "stage_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "assignee_id" UUID,
    "start_date" DATE,
    "due_date" DATE,
    "link" TEXT,
    "details" TEXT,
    "priority" "priority",
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_comments" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "titles_id_role_key" ON "titles"("id", "role");

-- CreateIndex
CREATE INDEX "stages_shoot_id_position_idx" ON "stages"("shoot_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "stages_id_shoot_id_key" ON "stages"("id", "shoot_id");

-- CreateIndex
CREATE INDEX "tasks_shoot_id_position_idx" ON "tasks"("shoot_id", "position");

-- CreateIndex
CREATE INDEX "tasks_stage_id_idx" ON "tasks"("stage_id");

-- CreateIndex
CREATE INDEX "tasks_assignee_id_idx" ON "tasks"("assignee_id");

-- CreateIndex
CREATE INDEX "task_comments_task_id_created_at_idx" ON "task_comments"("task_id", "created_at");

-- CreateIndex
CREATE INDEX "task_comments_author_id_idx" ON "task_comments"("author_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_title_id_role_fkey" FOREIGN KEY ("title_id", "role") REFERENCES "titles"("id", "role") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stages" ADD CONSTRAINT "stages_shoot_id_fkey" FOREIGN KEY ("shoot_id") REFERENCES "shoots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_shoot_id_fkey" FOREIGN KEY ("shoot_id") REFERENCES "shoots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_stage_id_shoot_id_fkey" FOREIGN KEY ("stage_id", "shoot_id") REFERENCES "stages"("id", "shoot_id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_comments" ADD CONSTRAINT "task_comments_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_comments" ADD CONSTRAINT "task_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Rules Prisma cannot express.
CREATE UNIQUE INDEX "titles_name_key" ON "titles" (lower("name"));
CREATE UNIQUE INDEX "stages_name_key" ON "stages" ("shoot_id", lower("name"));
CREATE UNIQUE INDEX "stages_one_done" ON "stages" ("shoot_id") WHERE "done";
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_dates_in_order" CHECK ("due_date" >= "start_date");
