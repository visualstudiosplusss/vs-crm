-- What the new projects of a space start with: steps and their names, board columns and what it delivers. Empty means video and photo, as it was for all.
ALTER TABLE "spaces" ADD COLUMN "setup" JSONB;
-- What a project calls its steps, where that differs from the usual names.
ALTER TABLE "projects" ADD COLUMN "step_names" JSONB NOT NULL DEFAULT '{}';
