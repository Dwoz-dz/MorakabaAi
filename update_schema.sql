-- قم بتشغيل هذا الكود في محرر SQL الخاص بـ Supabase لتحديث قاعدة البيانات
-- سيقوم هذا الكود بإضافة الأعمدة الناقصة إلى جدول الموظفين

ALTER TABLE public.employees 
ADD COLUMN IF NOT EXISTS group_name TEXT,
ADD COLUMN IF NOT EXISTS rank TEXT,
ADD COLUMN IF NOT EXISTS avatar TEXT,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());

-- إنشاء جدول سجلات نشاط الموظفين إذا لم يكن موجوداً
CREATE TABLE IF NOT EXISTS public.employee_activity_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- تفعيل RLS
ALTER TABLE public.employee_activity_logs ENABLE ROW LEVEL SECURITY;

-- سياسات سجلات نشاط الموظفين
DROP POLICY IF EXISTS "Users can view their own employee activity logs" ON public.employee_activity_logs;
CREATE POLICY "Users can view their own employee activity logs" ON public.employee_activity_logs FOR SELECT USING (
    employee_id IN (SELECT id FROM public.employees WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "Admins can view all employee activity logs" ON public.employee_activity_logs;
CREATE POLICY "Admins can view all employee activity logs" ON public.employee_activity_logs FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert employee activity logs" ON public.employee_activity_logs;
CREATE POLICY "Admins can insert employee activity logs" ON public.employee_activity_logs FOR INSERT WITH CHECK (public.is_admin());

-- إنشاء مجلدات التخزين (Storage Buckets)
INSERT INTO storage.buckets (id, name, public) VALUES ('weapon-checks', 'weapon-checks', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('fuel-receipts', 'fuel-receipts', true) ON CONFLICT (id) DO NOTHING;

-- سياسات مجلدات التخزين
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id IN ('weapon-checks', 'fuel-receipts'));
CREATE POLICY "Authenticated users can upload" ON storage.objects FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND bucket_id IN ('weapon-checks', 'fuel-receipts'));

