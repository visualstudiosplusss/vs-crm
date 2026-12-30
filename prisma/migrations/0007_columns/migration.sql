-- The board's columns in the order people put them. Empty is the usual order.
ALTER TABLE "projects" ADD COLUMN "columns" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
