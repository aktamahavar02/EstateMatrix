-- Additive and safe to rerun. Older clients can ignore both nullable fields.
ALTER TABLE user_projects
  ADD COLUMN IF NOT EXISTS note text,
  ADD COLUMN IF NOT EXISTS visit_status varchar;
