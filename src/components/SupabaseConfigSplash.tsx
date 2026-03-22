import React from 'react';

const SupabaseConfigSplash: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background-light p-6 text-center font-display">
      <div className="size-20 rounded-3xl bg-primary/10 flex items-center justify-center text-primary mb-6 animate-pulse">
        <span className="material-symbols-outlined text-4xl">database</span>
      </div>
      <h2 className="text-2xl font-black text-slate-900 mb-4 tracking-tight">إعداد Supabase مطلوب</h2>
      <p className="text-slate-500 text-sm font-medium mb-8 leading-relaxed">
        لتفعيل الخدمات السحابية وتخزين البيانات، يرجى إضافة مفاتيح Supabase في إعدادات التطبيق.
      </p>
      
      <div className="w-full space-y-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-youth text-right">
        <h3 className="text-xs font-black text-primary uppercase tracking-widest mb-4">خطوات الإعداد:</h3>
        <ol className="space-y-3 text-xs font-bold text-slate-600 list-decimal list-inside">
          <li>افتح <strong>Settings</strong> (أيقونة الترس ⚙️ في الزاوية العلوية اليمنى).</li>
          <li>اختر <strong>Secrets</strong> من القائمة.</li>
          <li>أضف <code>VITE_SUPABASE_URL</code> مع رابط مشروعك.</li>
          <li>أضف <code>VITE_SUPABASE_ANON_KEY</code> مع مفتاح Anon الخاص بك.</li>
        </ol>
      </div>
      
      <p className="mt-8 text-[10px] font-black text-slate-400 uppercase tracking-widest">
        سيعاد بناء التطبيق تلقائياً بعد إضافة المفاتيح.
      </p>
    </div>
  );
};

export default SupabaseConfigSplash;
