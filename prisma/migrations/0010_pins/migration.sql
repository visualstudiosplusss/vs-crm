-- The projects someone keeps at the top. One that is deleted later just stops showing.
ALTER TABLE "users" ADD COLUMN "pins" UUID[] NOT NULL DEFAULT ARRAY[]::UUID[];
