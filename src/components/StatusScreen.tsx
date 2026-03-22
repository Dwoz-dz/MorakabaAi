import React from 'react';
import { motion } from 'motion/react';
import { supabase } from '../lib/supabase';

interface StatusScreenProps {
  type: 'PENDING' | 'REJECTED' | 'DISMISSED' | 'FROZEN' | 'NO_PROFILE' | 'CONNECTION_ERROR';
  onLogout?: () => void;
  onNavigate?: (screen: any) => void;
}

const StatusScreen: React.FC<StatusScreenProps> = ({ type, onLogout, onNavigate }) => {
  const [creating, setCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);

  const handleCreateProfile = async () => {
    setCreating(true);
    setCreateError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not found');

      const { error: insertError } = await supabase.from('employees').insert({
        user_id: user.id,
        name: user.user_metadata.name || user.user_metadata.full_name || 'موظف جديد',
        email: user.email,
        phone: user.user_metadata.phone || '',
        role: 'MEMBER',
        status: 'PENDING'
      });

      if (insertError) throw insertError;
      
      // Success - reload to trigger bootstrap again
      window.location.reload();
    } catch (err: any) {
      console.error('Error creating profile:', err);
      setCreateError(err.message || 'فشل إنشاء الملف. يرجى المحاولة لاحقاً.');
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = async () => {
    if (onLogout) {
      onLogout();
    } else {
      await supabase.auth.signOut();
    }
  };

  const config = {
    PENDING: {
      icon: 'hourglass_empty',
      color: 'text-amber-500',
      bg: 'bg-amber-50',
      title: 'حسابك قيد المراجعة',
      description: 'شكراً لتسجيلك. طلبك الآن قيد المراجعة من قبل الإدارة. ستتمكن من الدخول فور تفعيل حسابك.',
      showLogout: true,
      animate: true
    },
    REJECTED: {
      icon: 'cancel',
      color: 'text-red-500',
      bg: 'bg-red-50',
      title: 'تم رفض طلبك',
      description: 'عذراً، تم رفض طلب انضمامك للنظام. يرجى مراجعة الإدارة لمزيد من التفاصيل.',
      showLogout: true,
      animate: false
    },
    DISMISSED: {
      icon: 'block',
      color: 'text-red-500',
      bg: 'bg-red-50',
      title: 'تم توقيف حسابك',
      description: 'عذراً، لا يمكنك الوصول إلى النظام حالياً. يرجى مراجعة الإدارة.',
      showLogout: true,
      animate: false
    },
    FROZEN: {
      icon: 'ac_unit',
      color: 'text-blue-500',
      bg: 'bg-blue-50',
      title: 'حسابك مجمد',
      description: 'تم تجميد حسابك مؤقتاً. يرجى مراجعة الإدارة لتفعيل الحساب.',
      showLogout: true,
      animate: false
    },
    NO_PROFILE: {
      icon: 'person_off',
      color: 'text-slate-500',
      bg: 'bg-slate-50',
      title: 'لم يتم العثور على ملفك',
      description: 'يبدو أن حسابك موجود ولكن لم يتم إنشاء ملف الموظف الخاص بك بعد. يمكنك محاولة إنشاء الملف الآن.',
      showLogout: true,
      showCreateProfile: true,
      animate: false
    },
    CONNECTION_ERROR: {
      icon: 'wifi_off',
      color: 'text-red-500',
      bg: 'bg-red-50',
      title: 'خطأ في الاتصال',
      description: 'تعذر الاتصال بقاعدة البيانات. قد يكون الخادم متوقفاً أو هناك مشكلة في الشبكة. يرجى المحاولة لاحقاً.',
      showLogout: true,
      animate: true
    }
  };

  const current = config[type];

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-white p-6 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] size-[300px] bg-primary/5 rounded-full blur-[80px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] size-[250px] bg-accent/5 rounded-full blur-[70px]"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm z-10"
      >
        <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-8 text-center">
          <div className={`size-20 ${current.bg} rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-sm ${current.animate ? 'animate-pulse' : ''}`}>
            <span className={`material-symbols-outlined ${current.color} text-4xl`}>{current.icon}</span>
          </div>
          
          <h2 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">{current.title}</h2>
          <p className="text-slate-500 text-sm font-medium leading-relaxed mb-8 px-2">
            {current.description}
          </p>

          {createError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-xs font-bold">
              {createError}
            </div>
          )}

          <div className="space-y-3">
            {(current as any).showCreateProfile && (
              <button
                onClick={handleCreateProfile}
                disabled={creating}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-4 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-70"
              >
                {creating ? (
                  <div className="size-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-xl">person_add</span>
                    <span>إنشاء ملف الموظف الآن</span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={() => window.location.reload()}
              className="w-full bg-primary text-white font-bold py-4 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-xl">refresh</span>
              <span>تحديث الحالة</span>
            </button>
            
            {current.showLogout && (
              <button
                onClick={handleLogout}
                className="w-full bg-slate-50 text-slate-600 font-bold py-4 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-xl">logout</span>
                <span>تسجيل الخروج</span>
              </button>
            )}
          </div>
        </div>
        
        <p className="text-center mt-8 text-slate-300 text-[9px] font-black uppercase tracking-[0.3em]">System Status Protocol</p>
      </motion.div>
    </div>
  );
};

export default StatusScreen;
