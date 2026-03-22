-- Fix infinite recursion in RLS policies for employees table

-- 0. Clean up existing tables (Optional but recommended for a fresh start)
-- 1. Create a SECURITY DEFINER function to get the user role safely
-- This function runs with the privileges of the creator (postgres) and bypasses RLS
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_employees_updated_at') THEN
        CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();
    END IF;
END $$;

CREATE OR REPLACE FUNCTION public.get_user_role(user_uid UUID)
RETURNS TEXT AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role INTO v_role FROM public.employees WHERE user_id = user_uid;
  RETURN v_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. Update is_admin function to use the safe role getter
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if the user's email is in the admin list directly from the JWT token
  IF (auth.jwt() ->> 'email') IN ('mohcenneddam@gmail.com', 'zikara@gmail.com') THEN
    RETURN TRUE;
  END IF;

  -- Use the safe function to avoid infinite recursion
  RETURN public.get_user_role(auth.uid()) = 'ADMIN';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. Drop existing policies that might cause recursion
DROP POLICY IF EXISTS "Users can view their own employee record" ON public.employees;
DROP POLICY IF EXISTS "Users can insert their own employee record" ON public.employees;
DROP POLICY IF EXISTS "Admins can view all employee records" ON public.employees;
DROP POLICY IF EXISTS "Admins can update all employee records" ON public.employees;

-- 4. Recreate policies safely
CREATE POLICY "Users can view their own employee record" ON public.employees FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own employee record" ON public.employees FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all employee records" ON public.employees FOR SELECT USING (
  (auth.jwt() ->> 'email') IN ('mohcenneddam@gmail.com', 'zikara@gmail.com') OR
  public.get_user_role(auth.uid()) = 'ADMIN'
);

CREATE POLICY "Admins can update all employee records" ON public.employees FOR UPDATE USING (
  (auth.jwt() ->> 'email') IN ('mohcenneddam@gmail.com', 'zikara@gmail.com') OR
  public.get_user_role(auth.uid()) = 'ADMIN'
);
