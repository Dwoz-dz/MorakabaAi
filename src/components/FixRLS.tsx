import React from 'react';
import { motion } from 'motion/react';

const FixRLS: React.FC = () => {
  const sqlCode = `-- 1. تعطيل RLS مؤقتاً لتنظيف السياسات والوظائف
ALTER TABLE public.employees DISABLE ROW LEVEL SECURITY;

-- 2. حذف الوظائف القديمة تماماً (CASCADE لحذف الاعتمادات)
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;
DROP FUNCTION IF EXISTS public.get_user_role(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.get_auth_user_role() CASCADE;

-- 3. حذف جميع السياسات القديمة المتعارضة
DROP POLICY IF EXISTS "Users can view their own employee record" ON public.employees;
DROP POLICY IF EXISTS "Users can insert their own employee record" ON public.employees;
DROP POLICY IF EXISTS "Admins can view all employee records" ON public.employees;
DROP POLICY IF EXISTS "Admins can update all employee records" ON public.employees;
DROP POLICY IF EXISTS "Admins can manage all employee records" ON public.employees;
DROP POLICY IF EXISTS "Admins can manage all employees" ON public.employees;
DROP POLICY IF EXISTS "Employees can view their own profile" ON public.employees;
DROP POLICY IF EXISTS "employees_self_select" ON public.employees;
DROP POLICY IF EXISTS "employees_self_insert" ON public.employees;
DROP POLICY IF EXISTS "employees_admin_all" ON public.employees;

-- 4. التأكد من وجود عمود updated_at
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());

-- 5. إنشاء وظيفة جلب الرتبة بأمان (SECURITY DEFINER)
-- هذه الوظيفة تتجاوز RLS لأنها تعمل بصلاحيات المالك (postgres)
CREATE OR REPLACE FUNCTION public.get_auth_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.employees WHERE user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;

-- 6. إنشاء وظيفة التحقق من المدير بأمان لتجنب التكرار اللانهائي
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  -- التحقق من البريد الإلكتروني مباشرة من التوكن (أسرع وأكثر أماناً)
  IF (auth.jwt() ->> 'email') IN ('mohcenneddam@gmail.com', 'zikara@gmail.com') THEN
    RETURN TRUE;
  END IF;

  -- استخدام الوظيفة الآمنة لجلب الرتبة من قاعدة البيانات
  RETURN COALESCE(public.get_auth_user_role(), 'MEMBER') = 'ADMIN';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 7. إعادة تفعيل RLS
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

-- 8. إنشاء سياسات جديدة نظيفة وغير تكرارية
-- المستخدم يمكنه رؤية سجله الخاص دائماً
CREATE POLICY "employees_self_select" 
ON public.employees FOR SELECT 
USING (auth.uid() = user_id);

-- المستخدم يمكنه إضافة سجله الخاص عند التسجيل
CREATE POLICY "employees_self_insert" 
ON public.employees FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- المدير يمكنه القيام بكل شيء (باستخدام الوظيفة الآمنة is_admin)
CREATE POLICY "employees_admin_all" 
ON public.employees FOR ALL 
USING (public.is_admin());

-- 9. تصحيح رتبة sidou@gmail.com (ليكون موظف وليس مدير)
UPDATE public.employees 
SET role = 'MEMBER' 
WHERE email = 'sidou@gmail.com';`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(sqlCode);
    alert('تم نسخ الكود بنجاح!');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F8FAFC] p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-3xl bg-white rounded-3xl shadow-xl border border-red-100 overflow-hidden"
      >
        <div className="p-8 bg-red-50 border-b border-red-100 flex items-center gap-4">
          <div className="size-12 bg-red-100 rounded-full flex items-center justify-center text-red-600">
            <span className="material-symbols-outlined text-2xl">error</span>
          </div>
          <div>
            <h2 className="text-2xl font-black text-red-900">خطأ في قاعدة البيانات (Infinite Recursion)</h2>
            <p className="text-red-700 font-medium mt-1">
              يوجد خطأ في سياسات الأمان (RLS) في Supabase يمنع التطبيق من العمل.
            </p>
          </div>
        </div>

        <div className="p-8 space-y-6">
          <p className="text-slate-600 leading-relaxed font-medium">
            لإصلاح هذه المشكلة، يرجى اتباع الخطوات التالية:
            <br />1. افتح لوحة تحكم Supabase الخاصة بك.
            <br />2. انتقل إلى محرر SQL (SQL Editor).
            <br />3. انسخ الكود التالي وقم بتشغيله (Run).
            <br />4. بعد نجاح العملية، قم بتحديث هذه الصفحة.
          </p>

          <div className="relative">
            <div className="absolute top-4 right-4">
              <button
                onClick={copyToClipboard}
                className="bg-slate-800 hover:bg-black text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"
              >
                <span className="material-symbols-outlined text-sm">content_copy</span>
                نسخ الكود
              </button>
            </div>
            <pre className="bg-slate-900 text-slate-50 p-6 rounded-2xl overflow-x-auto text-left text-sm font-mono leading-relaxed" dir="ltr">
              <code>{sqlCode}</code>
            </pre>
          </div>

          <div className="flex justify-center pt-4">
            <button
              onClick={() => window.location.reload()}
              className="bg-primary hover:bg-primary/90 text-white px-8 py-4 rounded-xl font-bold flex items-center gap-2 transition-all active:scale-95"
            >
              <span className="material-symbols-outlined">refresh</span>
              تحديث الصفحة بعد إصلاح الخطأ
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default FixRLS;
