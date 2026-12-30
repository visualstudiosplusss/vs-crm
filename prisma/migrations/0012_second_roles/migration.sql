-- What else someone does besides their main role, like an editor who also films.
ALTER TABLE "users" ADD COLUMN "also" "role"[] NOT NULL DEFAULT ARRAY[]::"role"[];
-- Rights over the studio only ever come from the main role.
ALTER TABLE "users" ADD CONSTRAINT "users_also_check" CHECK (NOT "also" && ARRAY['admin', 'manager']::"role"[]);
