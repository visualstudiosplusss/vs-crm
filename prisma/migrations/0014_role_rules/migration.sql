-- What the people with a role an admin made may do. Until now that came from the role it was based on, so those keep exactly that.
CREATE TYPE "rule" AS ENUM ('see', 'projects', 'proposals', 'tasks', 'shoots', 'pick', 'time', 'kit');
ALTER TABLE "titles" ADD COLUMN "rules" "rule"[] NOT NULL DEFAULT ARRAY[]::"rule"[];
UPDATE "titles" SET "rules" = CASE "role"::text
  WHEN 'manager' THEN ARRAY['see', 'projects', 'proposals', 'tasks', 'shoots']::"rule"[]
  WHEN 'camera' THEN ARRAY['kit']::"rule"[]
  ELSE ARRAY[]::"rule"[] END;
