-- Who belongs to which space. People only see projects in their own spaces, and managers only manage those.
CREATE TABLE "space_members" (
    "space_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,

    CONSTRAINT "space_members_pkey" PRIMARY KEY ("space_id", "user_id")
);
CREATE INDEX "space_members_user_id_idx" ON "space_members"("user_id");
ALTER TABLE "space_members" ADD CONSTRAINT "space_members_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "space_members" ADD CONSTRAINT "space_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
