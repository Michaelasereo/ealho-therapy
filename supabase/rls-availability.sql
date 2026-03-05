-- RLS for availability tables. Run in Supabase SQL Editor after tables exist.
-- therapy_availability_schedule: public SELECT (booking page); therapist INSERT/UPDATE/DELETE own.
-- therapy_availability_overrides: public SELECT; therapist INSERT/UPDATE/DELETE own.

ALTER TABLE therapy_availability_schedule ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read schedules" ON therapy_availability_schedule;
CREATE POLICY "Public read schedules"
  ON therapy_availability_schedule FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Therapist manage own schedule" ON therapy_availability_schedule;
CREATE POLICY "Therapist manage own schedule"
  ON therapy_availability_schedule FOR ALL
  USING (
    therapist_id IN (
      SELECT id FROM therapy_therapists WHERE profile_id = auth.uid()
    )
  );

ALTER TABLE therapy_availability_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read overrides" ON therapy_availability_overrides;
CREATE POLICY "Public read overrides"
  ON therapy_availability_overrides FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Therapist manage own overrides" ON therapy_availability_overrides;
CREATE POLICY "Therapist manage own overrides"
  ON therapy_availability_overrides FOR ALL
  USING (
    therapist_id IN (
      SELECT id FROM therapy_therapists WHERE profile_id = auth.uid()
    )
  );
