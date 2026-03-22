import React, { useState } from 'react';
import { NavigationProps } from '../types';
import { supabase } from '../lib/supabase';
import { motion } from 'motion/react';

const LoginAdmin: React.FC<NavigationProps> = ({ onNavigate }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();

    try {
      console.log('Attempting admin login for:', normalizedEmail);
      
      // 1. Special Admin Bypass for "Email not confirmed"
      // This calls the RPC to confirm the email programmatically if it's one of our admins
      if (['mohcenneddam@gmail.com', 'zikara@gmail.com'].includes(normalizedEmail)) {
        console.log('Special admin detected, attempting auto-confirmation bypass...');
        try {
          await supabase.rpc('confirm_admin_account', { admin_email: normalizedEmail });
        } catch (confirmErr) {
          console.warn('Auto-confirm RPC failed (might not be installed yet):', confirmErr);
        }
      }

      // 2. Perform the actual login
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (authError) {
        console.error('Login error:', authError);
        if (authError.message?.includes('Email not confirmed')) {
          setError('⚠️ البريد غير مؤكد! يرجى إيقاف خيار "Confirm email" من إعدادات Supabase Auth للسماح بالدخول المباشر.');
        } else if (authError.message?.includes('Invalid login credentials')) {
          setError('البريد الإلكتروني أو كلمة السر غير صحيحة. يرجى التأكد من البيانات أو تسجيل حساب جديد.');
        } else {
          setError(authError.message || 'فشل تسجيل الدخول');
        }
        setLoading(false);
        return;
      }
      
      console.log('Admin login successful!');
      // App.tsx handles navigation via onAuthStateChange
      
    } catch (err: any) {
      console.error('Caught login error:', err);
      setError('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F8FAFC] p-6 relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] right-[-5%] size-[600px] bg-primary/5 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] left-[-5%] size-[500px] bg-accent/5 rounded-full blur-[100px]"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md z-10"
      >
        <div className="bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-slate-100 overflow-hidden">
          {/* Header Section */}
          <div className="p-10 pt-14 text-center bg-slate-50/50 border-b border-slate-100 relative">
            <div className="inline-flex size-20 bg-primary/10 rounded-[2rem] items-center justify-center mb-6 shadow-inner">
              <span className="material-symbols-outlined text-primary text-4xl font-fill">admin_panel_settings</span>
            </div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-2">بوابة الإدارة</h2>
            <p className="text-slate-400 text-sm font-medium">الوصول للمسؤولين المصرح لهم فقط</p>
          </div>

          {/* Form Section */}
          <form onSubmit={handleLogin} className="p-10 space-y-6">
            {error && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-600 text-sm font-bold leading-relaxed"
              >
                <span className="material-symbols-outlined text-lg mt-0.5">error</span>
                <span>{error}</span>
              </motion.div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">البريد الإلكتروني للإدارة</label>
              <div className="relative group">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-300 group-focus-within:text-primary transition-colors">verified_user</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4.5 pl-12 pr-4 text-slate-900 font-bold focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                  placeholder="admin@company.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">كلمة المرور</label>
              <div className="relative group">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-300 group-focus-within:text-primary transition-colors">lock</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4.5 pl-12 pr-4 text-slate-900 font-bold focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 hover:bg-black text-white font-black py-4.5 rounded-2xl shadow-xl shadow-slate-900/20 transition-all active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-3 mt-4 group"
            >
              {loading ? (
                <div className="size-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>دخول لوحة التحكم</span>
                  <span className="material-symbols-outlined text-xl group-hover:translate-x-1 transition-transform">dashboard_customize</span>
                </>
              )}
            </button>
          </form>

          {/* Footer Section */}
          <div className="p-10 pt-0 flex flex-col gap-4 items-center relative z-20">
            <button 
              type="button"
              onClick={() => onNavigate('LOGIN_MEMBER')}
              className="text-slate-400 hover:text-primary text-xs font-black uppercase tracking-[0.15em] transition-colors py-2 active:scale-95"
            >
              العودة لدخول الموظفين
            </button>
          </div>
        </div>
        
        <div className="mt-10 flex items-center justify-center gap-3">
          <span className="size-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]"></span>
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">Admin Node Active</p>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginAdmin;
