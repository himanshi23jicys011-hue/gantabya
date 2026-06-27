-- Make User.email optional (USER accounts may sign up with phone only).
-- The unique constraint stays; Postgres allows multiple NULLs under a UNIQUE index.
ALTER TABLE "User" ALTER COLUMN "email" DROP NOT NULL;
