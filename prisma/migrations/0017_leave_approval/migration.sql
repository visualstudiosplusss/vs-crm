-- Leave waits until a project manager or admin approves it. Leave added before this waits too.
CREATE TYPE "leave_status" AS ENUM ('pending', 'approved', 'declined');
ALTER TABLE "leaves" ADD COLUMN "status" "leave_status" NOT NULL DEFAULT 'pending';
