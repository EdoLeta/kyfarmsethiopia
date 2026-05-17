-- Ox fattening tracker tables
-- Run this in the Supabase dashboard → SQL editor

CREATE TABLE IF NOT EXISTS ox_profiles (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id    uuid NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  name       text NOT NULL,
  status     text NOT NULL DEFAULT 'Active',
  notes      text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ox_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "farm members can manage ox_profiles"
  ON ox_profiles
  USING (farm_id IN (
    SELECT farm_id FROM farm_members WHERE user_id = auth.uid()
  ));

CREATE TABLE IF NOT EXISTS ox_measurements (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ox_id          uuid NOT NULL REFERENCES ox_profiles(id) ON DELETE CASCADE,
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
