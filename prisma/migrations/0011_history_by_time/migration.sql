-- The activity feed reads the newest changes of everything.
CREATE INDEX "history_at_idx" ON "history"("at");
