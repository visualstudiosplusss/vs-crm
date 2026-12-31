-- To-dos that belong to no project. The app calls them to-dos, but "todos" are those on a project's card.
ALTER TYPE "subject" ADD VALUE 'errand';
CREATE TABLE "errands" (
    "id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "who_id" UUID,
    "author_id" UUID NOT NULL,
    "due_date" DATE,
    "done_on" DATE,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "errands_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "errands_who_id_idx" ON "errands"("who_id");
CREATE INDEX "errands_done_on_idx" ON "errands"("done_on");
ALTER TABLE "errands" ADD CONSTRAINT "errands_who_id_fkey" FOREIGN KEY ("who_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "errands" ADD CONSTRAINT "errands_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
