import React, { useState } from 'react';
import { NavigationProps } from '../types';
import { notificationService } from '../services/notificationService';

const NewNotification: React.FC<NavigationProps> = ({ onNavigate }) => {
  const [selectedTarget, setSelectedTarget] = useState<'ALL' | 'KHALIL21' | 'KHALIL29' | 'SEARCH_TEAM'>('ALL');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const targets = [
    { id: 'ALL' as const, label: 'جميع الأعضاء', icon: 'groups' },
    { id: 'KHALIL21' as const, label: 'خليل 21', icon: 'person' },
    { id: 'KHALIL29' as const, label: 'خليل 29', icon: 'person' },
    { id: 'SEARCH_TEAM' as const, label: 'فرقة البحث والوقاية', icon: 'security' },
  ];

  const handleSend = async () => {
    if (!title || !message) return;
    setIsSending(true);
    try {
      await notificationService.sendNotification({
        title,
        message,
        target: selectedTarget,
      });
      setIsSuccess(true);
      setTimeout(() => {
        onNavigate('DASHBOARD');
      }, 2000);
    } catch (error) {
      console.error('Error sending notification:', error);
    } finally {
      setIsSending(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!title || !message) return;
    setIsSavingDraft(true);
    try {
      await notificationService.saveDraft({
        title,
        message,
        target: selectedTarget,
      });
      onNavigate('DASHBOARD');
    } catch (error) {
      console.error('Error saving draft:', error);
    } finally {
      setIsSavingDraft(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="bg-bg-light font-arabic text-slate-900 min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="size-24 bg-emerald-500 text-white rounded-full flex items-center justify-center mb-6 shadow-premium animate-bounce">
          <span className="material-symbols-outlined text-5xl">check</span>
        </div>
        <h2 className="text-2xl font-black mb-2">تم الإرسال بنجاح!</h2>
        <p className="text-slate-500 font-bold mb-8">تم إرسال التنبيه إلى {targets.find(t => t.id === selectedTarget)?.label} بنجاح.</p>
        <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 animate-progress"></div>
        </div>
        <p className="text-[10px] font-black text-slate-400 mt-4 uppercase tracking-widest">جاري العودة للرئيسية...</p>
      </div>
    );
  }

  return (
    <div className="bg-bg-light font-arabic text-slate-900 min-h-screen flex flex-col relative overflow-x-hidden">
      {/* Premium Background Gradients */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -mr-64 -mt-64 z-0"></div>
      <div className="fixed bottom-0 left-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] -ml-64 -mb-64 z-0"></div>

      <header className="p-6 flex items-center justify-between bg-white/70 backdrop-blur-xl border-b border-slate-100 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <button onClick={() => onNavigate('DASHBOARD')} className="size-10 rounded-xl bg-slate-50 text-slate-400 hover:text-primary transition-colors flex items-center justify-center">
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
          <div>
            <h1 className="text-xl font-black text-slate-900">إرسال تنبيه</h1>
            <p className="text-[10px] font-bold text-primary uppercase tracking-widest">NEW NOTIFICATION</p>
          </div>
        </div>
        <button 
          onClick={handleSaveDraft}
          disabled={isSavingDraft || !title || !message}
          className="h-10 px-4 rounded-xl bg-primary/5 text-primary text-[10px] font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all disabled:opacity-50"
        >
          {isSavingDraft ? 'جاري الحفظ...' : 'حفظ مسودة'}
        </button>
      </header>

      <main className="p-6 space-y-8 flex-1 overflow-y-auto pb-12 relative z-10">
        <section className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pr-2">عنوان التنبيه</label>
            <input 
              className="w-full h-16 bg-white border border-slate-100 rounded-[2rem] px-6 text-sm font-bold outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all shadow-premium" 
              placeholder="أدخل عنواناً مختصراً..." 
              type="text" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pr-2">محتوى الرسالة</label>
            <textarea 
              className="w-full p-6 bg-white border border-slate-100 rounded-[2.5rem] text-sm font-bold outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all shadow-premium min-h-[200px] resize-none" 
              placeholder="اكتب تفاصيل التنبيه هنا..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            ></textarea>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">تحديد المستهدفين</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {targets.map((target) => (
              <button
                key={target.id}
                onClick={() => setSelectedTarget(target.id)}
                className={`flex flex-col items-center justify-center p-6 rounded-[2rem] border-2 transition-all duration-300 ${
                  selectedTarget === target.id 
                    ? 'border-primary bg-primary/5 text-primary shadow-premium' 
                    : 'border-white bg-white text-slate-400 hover:border-slate-100 shadow-premium'
                }`}
              >
                <div className={`size-12 rounded-2xl flex items-center justify-center mb-3 transition-colors ${selectedTarget === target.id ? 'bg-primary text-white' : 'bg-slate-50 text-slate-300'}`}>
                  <span className={`material-symbols-outlined text-2xl ${selectedTarget === target.id ? 'font-fill' : ''}`}>{target.icon}</span>
                </div>
                <span className="text-[11px] font-black tracking-tight">{target.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="bg-amber-50/50 p-6 rounded-[2rem] border border-amber-100/50 flex items-start gap-4">
          <div className="size-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 shrink-0">
            <span className="material-symbols-outlined text-xl">warning</span>
          </div>
          <p className="text-[11px] text-amber-800/70 font-bold leading-relaxed">
            تنبيه: سيتم إرسال هذه الرسالة كإشعار فوري (Push Notification) لجميع الأجهزة المرتبطة بالمستهدفين المحددين أعلاه.
          </p>
        </section>

        <button 
          onClick={handleSend}
          disabled={isSending || !title || !message}
          className={`w-full h-16 rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-premium flex items-center justify-center gap-3 active:scale-[0.98] transition-all ${isSending || !title || !message ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-primary text-white shadow-lg shadow-primary/20'}`}
        >
          {isSending ? (
            <>
              <span className="size-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              جاري الإرسال...
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-xl">send</span> إرسال التنبيه الآن
            </>
          )}
        </button>
      </main>
    </div>
  );
};

export default NewNotification;
