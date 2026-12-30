-- Stages only project managers and admins can move tasks in or out of.
ALTER TABLE "stages" ADD COLUMN "locked" BOOLEAN NOT NULL DEFAULT false;
