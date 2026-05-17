-- Ox fattening tracker — measurement table only
-- (ox_profiles removed: measurements link directly to livestock records)
-- Run this in the Supabase dashboard → SQL editor

-- Drop old ox_profiles table if it exists (safe to run multiple times)
DROP TABLE IF EXISTS ox_measurements;
DROP TABLE IF EXISTS ox_profiles;

CREATE TABLE IF NOT EXISTS ox_measurements (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  livestock_id   uuid NOT NULL REFERENCES livestock(id) ON DELETE CASCADE,
  farm_id        uuid NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  date           date NOT NULL,
  heart_girth    numeric(6,1) NOT NULL,
  body_length    numeric(6,1) NOT NULL,
  unit           text NOT NULL DEFAULT 'cm',
  feed_notes     text,
  appetite       text,
  health_notes   text,
  photo_url      text,
  photo_category text,
  created_at     timestamptz DEFAULT now()
);

ALTER TABLE ox_measurements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "farm members can manage ox_measurements"
  ON ox_measurements
  USING (farm_id IN (
    SELECT farm_id FROM farm_members WHERE user_id = auth.uid()
  ));
