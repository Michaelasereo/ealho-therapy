-- Ealho Therapy — run in Supabase SQL Editor
-- Trigger: on every new auth.users insert, set app_metadata (role, status) and create shared_profiles row.
-- Therapists get status = pending; patients get status = active. Role comes from raw_user_meta_data at signup.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role text;
  user_status text;
  user_full_name text;
  user_phone text;
BEGIN
  -- Read role from signup metadata (passed during signUp)
  user_role := COALESCE(NEW.raw_user_meta_data->>'role', 'patient');
  -- Therapists start as pending; patients as active
  user_status := CASE WHEN user_role = 'therapist' THEN 'pending' ELSE 'active' END;
  user_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'fullName', '');
  user_phone := COALESCE(NEW.raw_user_meta_data->>'phone', '');

  -- Write role and status to JWT app_metadata (so middleware and RLS can use them)
  UPDATE auth.users
  SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', user_role, 'status', user_status)
  WHERE id = NEW.id;

  -- Create shared_profiles row (id matches auth.users.id)
  INSERT INTO public.shared_profiles (id, role, full_name, phone, status, created_at, updated_at)
  VALUES (NEW.id, user_role, user_full_name, user_phone, user_status, now(), now());

  RETURN NEW;
END;
$$;

-- Drop trigger if it exists so this script is idempotent
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
