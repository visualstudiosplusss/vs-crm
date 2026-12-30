-- Stages where the client answers, and the answer itself, which is a comment with a verdict.
ALTER TABLE "stages" ADD COLUMN "review" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "task_comments" ADD COLUMN "approved" BOOLEAN;
UPDATE "stages" SET "review" = true WHERE lower("name") IN ('client review', 'final approval') AND NOT "done";
