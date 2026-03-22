import React, { useState } from 'react';
import { NavigationProps } from '../types';
import { supabase } from '../lib/supabase';
import { motion } from 'motion/react';

const RegisterMember: React.FC<NavigationProps> = ({ onNavigate }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const normalizedEmail = formData.email.trim().toLowerCase();

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: formData.password,
        options: {
          data: {
            name: formData.name,
            phone: formData.phone,
          }
        }
      });

      if (authError) {
        console.error('Registration error:', authError);
        throw authError;
      }

      if (authData.user) {
        setSuccess(true);
      }
    } catch (err: any) {
      console.error('Caught registration error:', err);
      
      let errorMessage = 'فشل إنشاء الحساب. يرجى التأكد من البيانات.';
      
      if (err.message) {
        const msg = err.message.toLowerCase();
        if (msg.includes('user already registered') || msg.includes('already exists')) {
          errorMessage = (
            <div className="flex flex-col gap-2">
              <span>هذا البريد الإلكتروني مسجل مسبقاً في النظام.</span>
              <button 
                type="button"
                onClick={() => onNavigate('LOGIN_MEMBER')}
                className="text-primary hover:underline flex items-center gap-1 mt-1"
              >
                <span className="material-symbols-outlined text-sm">login</span>
                اضغط هنا لتسجيل الدخول بدلاً من ذلك
              </button>
            </div>
          ) as any;
        } else if (msg.includes('password should be at least') || msg.includes('weak_password')) {
          errorMessage = 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.';
        } else if (msg.includes('invalid email') || msg.includes('invalid_email')) {
          errorMessage = 'صيغة البريد الإلكتروني غير صحيحة.';
        } else if (msg.includes('rate limit') || msg.includes('too many requests')) {
          errorMessage = 'تم تجاوز الحد المسموح به للمحاولات. يرجى المحاولة لاحقاً.';
        } else if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) {
          errorMessage = 'مشكلة في الاتصال بالإنترنت. يرجى التحقق من الشبكة والمحاولة مجدداً.';
        } else {
          // Fallback to the original message if it's something else, but translate common ones
          errorMessage = err.message;
        }
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F8FAFC] p-6 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-10%] right-[-5%] size-[600px] bg-emerald-500/5 rounded-full blur-[120px]"></div>
          <div className="absolute bottom-[-10%] left-[-5%] size-[500px] bg-primary/5 rounded-full blur-[100px]"></div>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-lg bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-slate-100 overflow-hidden text-center z-10"
        >
          <div className="p-12 pt-16">
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 20 }}
              className="size-28 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner border-8 border-white outline outline-1 outline-emerald-100"
            >
              <span className="material-symbols-outlined text-emerald-500 text-6xl font-fill">verified_user</span>
            </motion.div>
            
            <h2 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">تم إرسال الطلب بنجاح</h2>
            
            <div className="bg-slate-50 rounded-2xl p-6 mb-10 border border-slate-100 text-right space-y-3">
              <p className="text-slate-600 text-sm font-bold leading-relaxed">
                مرحباً بك في النظام. حسابك الآن <span className="text-amber-500">قيد المراجعة</span>.
              </p>
              <p className="text-slate-500 text-xs font-medium leading-relaxed">
                لن تتمكن من الدخول إلى لوحة التحكم حتى تتم الموافقة على حسابك من قبل الإدارة العليا.
              </p>
              <div className="pt-3 mt-3 border-t border-slate-200/60">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">المسؤولون عن الموافقة:</p>
                <div className="flex flex-col gap-1.5">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 bg-white px-3 py-1.5 rounded-lg border border-slate-100">
                    <span className="material-symbols-outlined text-[14px] text-primary">admin_panel_settings</span>
                    mohcenneddam@gmail.com
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 bg-white px-3 py-1.5 rounded-lg border border-slate-100">
                    <span className="material-symbols-outlined text-[14px] text-primary">admin_panel_settings</span>
                    zikara@gmail.com
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => onNavigate('LOGIN_MEMBER')}
              className="w-full bg-slate-900 hover:bg-black text-white font-black py-4.5 rounded-2xl shadow-xl shadow-slate-900/20 transition-all active:scale-95 flex items-center justify-center gap-3 group"
            >
              <span>العودة لتسجيل الدخول</span>
              <span className="material-symbols-outlined text-xl group-hover:-translate-x-1 transition-transform">arrow_back</span>
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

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
        className="w-full max-w-xl z-10"
      >
        <div className="bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-slate-100 overflow-hidden">
          {/* Header Section */}
          <div className="p-10 pt-12 text-center border-b border-slate-50 bg-slate-50/50 relative">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-primary"></div>
            <div className="inline-flex size-16 bg-white rounded-2xl items-center justify-center mb-6 shadow-sm border border-slate-100">
              <span className="material-symbols-outlined text-primary text-3xl font-fill">badge</span>
            </div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-3">طلب انضمام موظف</h2>
            <p className="text-slate-500 text-xs font-bold leading-relaxed max-w-sm mx-auto">
              يرجى تعبئة البيانات بدقة. سيتم مراجعة طلبك من قبل الإدارة قبل تفعيل الحساب.
            </p>
          </div>

          {/* Form Section */}
          <form onSubmit={handleRegister} className="p-10 space-y-6">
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">الاسم الكامل</label>
                <div className="relative group">
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-300 group-focus-within:text-primary transition-colors">person</span>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pr-12 pl-4 text-slate-900 font-bold focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                    placeholder="الاسم الثلاثي"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">رقم الهاتف</label>
                <div className="relative group">
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-300 group-focus-within:text-primary transition-colors">call</span>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pr-12 pl-4 text-slate-900 font-bold focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all outline-none text-left"
                    placeholder="05XX XXX XXX"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">البريد الإلكتروني</label>
                <div className="relative group">
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-300 group-focus-within:text-primary transition-colors">mail</span>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pr-12 pl-4 text-slate-900 font-bold focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all outline-none text-left"
                    placeholder="name@company.com"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">كلمة المرور</label>
                <div className="relative group">
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-300 group-focus-within:text-primary transition-colors">lock</span>
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pr-12 pl-4 text-slate-900 font-bold focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all outline-none text-left"
                    placeholder="••••••••"
                    dir="ltr"
                  />
                </div>
              </div>
            </div>

            <div className="bg-amber-50/50 border border-amber-100/50 rounded-2xl p-4 flex items-start gap-3 mt-6">
              <span className="material-symbols-outlined text-amber-500 text-lg mt-0.5">info</span>
              <p className="text-amber-700 text-xs font-bold leading-relaxed">
                بمجرد التسجيل، سيتم إرسال طلبك إلى الإدارة. لن تتمكن من استخدام النظام حتى يتم اعتماد حسابك.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary-dark text-white font-black py-4.5 rounded-2xl shadow-xl shadow-primary/20 transition-all active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-3 mt-2 group"
            >
              {loading ? (
                <div className="size-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>إرسال طلب الانضمام</span>
                  <span className="material-symbols-outlined text-xl group-hover:-translate-x-1 transition-transform">send</span>
                </>
              )}
            </button>
          </form>

          {/* Footer Section */}
          <div className="p-8 pt-0 flex flex-col gap-4 items-center relative z-20 bg-white">
            <div className="w-full h-px bg-slate-100 mb-2"></div>
            <button
              type="button"
              onClick={() => onNavigate('LOGIN_MEMBER')}
              className="text-slate-400 hover:text-primary text-xs font-black uppercase tracking-[0.15em] transition-colors py-2 active:scale-95 flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-sm">login</span>
              لديك حساب بالفعل؟ سجل دخولك
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default RegisterMember;
