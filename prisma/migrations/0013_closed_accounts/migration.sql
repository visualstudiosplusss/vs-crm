-- When an account was deleted. The row stays, because finished work and the history name the person.
ALTER TABLE "users" ADD COLUMN "removed_at" TIMESTAMPTZ(3);
