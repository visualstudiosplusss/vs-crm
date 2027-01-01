-- Projects can have steps of their own, in any order, so a step is no longer one of a fixed list. What is saved stays the same.
ALTER TABLE "projects" DROP CONSTRAINT "projects_has_steps", DROP CONSTRAINT "projects_step_is_ticked";
ALTER TABLE "projects" ALTER COLUMN "steps" TYPE TEXT[] USING "steps"::TEXT[], ALTER COLUMN "step" TYPE TEXT USING "step"::TEXT;
-- The order counts from now on, so those there are get the order they were always shown in.
UPDATE "projects" p SET "steps" = ARRAY(SELECT s.step FROM unnest(ARRAY['proposal', 'approval', 'shooting', 'editing']) WITH ORDINALITY AS s(step, n) WHERE s.step = ANY (p."steps") ORDER BY s.n);
ALTER TABLE "projects" ADD CONSTRAINT "projects_has_steps" CHECK (cardinality("steps") > 0), ADD CONSTRAINT "projects_step_is_ticked" CHECK ("step" = 'published' OR "step" = ANY ("steps"));
DROP TYPE "project_step";
