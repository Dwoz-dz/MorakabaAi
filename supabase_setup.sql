-- 0. Clean up existing tables (Optional but recommended for a fresh start)
DROP TABLE IF EXISTS public.activity_logs CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.weapon_checks CASCADE;
DROP TABLE IF EXISTS public.weekly_rest CASCADE;
DROP TABLE IF EXISTS public.fuel_entries CASCADE;
DROP TABLE IF EXISTS public.vehicle_types CASCADE;
DROP TABLE IF EXISTS public.employees CASCADE;

-- 1. Create the employees table
CREATE TABLE public.employees (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    group_name TEXT,
    rank TEXT,
    avatar TEXT,
    role TEXT DEFAULT 'MEMBER',
    status TEXT DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id)
);

-- 1.1. Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 1.2. Add trigger to employees
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

-- 2. Create other necessary tables
CREATE TABLE public.vehicle_types (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE TRIGGER update_vehicle_types_updated_at BEFORE UPDATE ON public.vehicle_types FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.fuel_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    vehicle_type_id UUID REFERENCES public.vehicle_types(id) ON DELETE SET NULL,
    fuel_type TEXT NOT NULL,
    quantity NUMERIC NOT NULL,
    distance NUMERIC NOT NULL,
    odometer NUMERIC NOT NULL,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE TRIGGER update_fuel_entries_updated_at BEFORE UPDATE ON public.fuel_entries FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.weekly_rest (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    rest_date DATE NOT NULL,
    status TEXT DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE TRIGGER update_weekly_rest_updated_at BEFORE UPDATE ON public.weekly_rest FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.weapon_checks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
    weapon_id TEXT NOT NULL,
    weapon_type TEXT NOT NULL,
    status TEXT NOT NULL,
    image_url TEXT,
    signature_url TEXT,
    check_status TEXT DEFAULT 'PENDING',
    admin_note TEXT,
    inspector_name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE TRIGGER update_weapon_checks_updated_at BEFORE UPDATE ON public.weapon_checks FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    target TEXT NOT NULL, -- 'ALL', 'EMPLOYEE', etc.
    status TEXT DEFAULT 'SENT',
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.activity_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    type TEXT NOT NULL, -- 'EMPLOYEE', 'FUEL', 'WEAPON', etc.
    icon TEXT NOT NULL,
    icon_color TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE TRIGGER update_activity_logs_updated_at BEFORE UPDATE ON public.activity_logs FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TABLE public.employee_activity_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE TRIGGER update_employee_activity_logs_updated_at BEFORE UPDATE ON public.employee_activity_logs FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fuel_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_rest ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weapon_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_activity_logs ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS Policies

-- Helper function to check if user is admin safely
CREATE OR REPLACE FUNCTION public.get_user_role(user_uid UUID)
RETURNS TEXT AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role INTO v_role FROM public.employees WHERE user_id = user_uid;
  RETURN v_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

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

-- Employees Policies
DROP POLICY IF EXISTS "Users can view their own employee record" ON public.employees;
CREATE POLICY "Users can view their own employee record" ON public.employees FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own employee record" ON public.employees;
CREATE POLICY "Users can insert their own employee record" ON public.employees FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all employee records" ON public.employees;
CREATE POLICY "Admins can view all employee records" ON public.employees FOR SELECT USING (
  (auth.jwt() ->> 'email') IN ('mohcenneddam@gmail.com', 'zikara@gmail.com') OR
  public.get_user_role(auth.uid()) = 'ADMIN'
);

DROP POLICY IF EXISTS "Admins can update all employee records" ON public.employees;
CREATE POLICY "Admins can update all employee records" ON public.employees FOR UPDATE USING (
  (auth.jwt() ->> 'email') IN ('mohcenneddam@gmail.com', 'zikara@gmail.com') OR
  public.get_user_role(auth.uid()) = 'ADMIN'
);

-- Vehicle Types Policies
DROP POLICY IF EXISTS "Admins can manage vehicle types" ON public.vehicle_types;
CREATE POLICY "Admins can manage vehicle types" ON public.vehicle_types FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Everyone can view vehicle types" ON public.vehicle_types;
CREATE POLICY "Everyone can view vehicle types" ON public.vehicle_types FOR SELECT USING (true);

-- Fuel Entries Policies
DROP POLICY IF EXISTS "Users can view their own fuel entries" ON public.fuel_entries;
CREATE POLICY "Users can view their own fuel entries" ON public.fuel_entries FOR SELECT USING (
    employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can insert their own fuel entries" ON public.fuel_entries;
CREATE POLICY "Users can insert their own fuel entries" ON public.fuel_entries FOR INSERT WITH CHECK (
    employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can view all fuel entries" ON public.fuel_entries;
CREATE POLICY "Admins can view all fuel entries" ON public.fuel_entries FOR SELECT USING (public.is_admin());

-- Weekly Rest Policies
DROP POLICY IF EXISTS "Users can view their own weekly rest" ON public.weekly_rest;
CREATE POLICY "Users can view their own weekly rest" ON public.weekly_rest FOR SELECT USING (
    employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can insert their own weekly rest" ON public.weekly_rest;
CREATE POLICY "Users can insert their own weekly rest" ON public.weekly_rest FOR INSERT WITH CHECK (
    employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can view all weekly rest" ON public.weekly_rest;
CREATE POLICY "Admins can view all weekly rest" ON public.weekly_rest FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update all weekly rest" ON public.weekly_rest;
CREATE POLICY "Admins can update all weekly rest" ON public.weekly_rest FOR UPDATE USING (public.is_admin());

-- Weapon Checks Policies
DROP POLICY IF EXISTS "Users can view their own weapon checks" ON public.weapon_checks;
CREATE POLICY "Users can view their own weapon checks" ON public.weapon_checks FOR SELECT USING (
    employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can insert their own weapon checks" ON public.weapon_checks;
CREATE POLICY "Users can insert their own weapon checks" ON public.weapon_checks FOR INSERT WITH CHECK (
    employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can view all weapon checks" ON public.weapon_checks;
CREATE POLICY "Admins can view all weapon checks" ON public.weapon_checks FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update all weapon checks" ON public.weapon_checks;
CREATE POLICY "Admins can update all weapon checks" ON public.weapon_checks FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete weapon checks" ON public.weapon_checks;
CREATE POLICY "Admins can delete weapon checks" ON public.weapon_checks FOR DELETE USING (public.is_admin());

-- Notifications Policies
DROP POLICY IF EXISTS "Users can view their notifications" ON public.notifications;
CREATE POLICY "Users can view their notifications" ON public.notifications FOR SELECT USING (
    target = 'ALL' OR employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can update their notifications" ON public.notifications;
CREATE POLICY "Users can update their notifications" ON public.notifications FOR UPDATE USING (
    employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can manage all notifications" ON public.notifications;
CREATE POLICY "Admins can manage all notifications" ON public.notifications FOR ALL USING (public.is_admin());

-- Activity Logs Policies
DROP POLICY IF EXISTS "Admins can view all activity logs" ON public.activity_logs;
CREATE POLICY "Admins can view all activity logs" ON public.activity_logs FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert activity logs" ON public.activity_logs;
CREATE POLICY "Admins can insert activity logs" ON public.activity_logs FOR INSERT WITH CHECK (public.is_admin());

-- Employee Activity Logs Policies
DROP POLICY IF EXISTS "Users can view their own employee activity logs" ON public.employee_activity_logs;
CREATE POLICY "Users can view their own employee activity logs" ON public.employee_activity_logs FOR SELECT USING (
    employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can view all employee activity logs" ON public.employee_activity_logs;
CREATE POLICY "Admins can view all employee activity logs" ON public.employee_activity_logs FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert employee activity logs" ON public.employee_activity_logs;
CREATE POLICY "Admins can insert employee activity logs" ON public.employee_activity_logs FOR INSERT WITH CHECK (public.is_admin());
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_role TEXT := 'MEMBER';
  v_status TEXT := 'PENDING';
BEGIN
  -- تعيين المدير تلقائياً بناءً على البريد الإلكتروني
  IF NEW.email IN ('mohcenneddam@gmail.com', 'zikara@gmail.com') THEN
    v_role := 'ADMIN';
    v_status := 'APPROVED';
  END IF;

  INSERT INTO public.employees (user_id, name, email, phone, role, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', 'موظف جديد'),
    NEW.email,
    NEW.raw_user_meta_data->>'phone',
    v_role,
    v_status
  )
  ON CONFLICT (user_id) DO UPDATE 
  SET role = EXCLUDED.role, status = EXCLUDED.status;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- الزناد (Trigger)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. إنشاء مجلدات التخزين (Storage Buckets)
INSERT INTO storage.buckets (id, name, public) VALUES ('weapon-checks', 'weapon-checks', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('fuel-receipts', 'fuel-receipts', true) ON CONFLICT (id) DO NOTHING;

-- سياسات مجلدات التخزين
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id IN ('weapon-checks', 'fuel-receipts'));

DROP POLICY IF EXISTS "Authenticated users can upload" ON storage.objects;
CREATE POLICY "Authenticated users can upload" ON storage.objects FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND bucket_id IN ('weapon-checks', 'fuel-receipts'));
