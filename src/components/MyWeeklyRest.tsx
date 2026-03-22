import React, { useState, useEffect } from 'react';
import { NavigationProps } from '../types';
import { weeklyRestService, WeeklyRestAssignment } from '../services/weeklyRestService';
import { supabase } from '../lib/supabase';

const MyWeeklyRest: React.FC<NavigationProps> = ({ onNavigate, employeeId }) => {
  const [assignment, setAssignment] = useState<WeeklyRestAssignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMyRest = async () => {
    try {
      setLoading(true);
      setError(null);

      if (employeeId) {
        const data = await weeklyRestService.getMyRestAssignment(employeeId);
        setAssignment(data);
      } else {
        setError('لم يتم العثور على بيانات الموظف. يرجى التأكد من تسجيل الدخول بشكل صحيح.');
      }
    } catch (err: any) {
      console.error('Error fetching my rest:', err);
      setError('حدث خطأ أثناء جلب بيانات الراحة الأسبوعية');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyRest();
  }, [employeeId]);

  const handleApprove = async () => {
    if (!assignment) return;
    try {
      setLoading(true);
      await weeklyRestService.updateRestStatus(assignment.id, 'APPROVED');
      await fetchMyRest();
    } catch (err: any) {
      console.error('Error approving rest:', err);
      alert('حدث خطأ أثناء تأكيد الراحة');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background-light min-h-screen flex flex-col font-display">
      {/* Header */}
      <header className="p-4 flex items-center justify-between bg-white border-b border-slate-100 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <button onClick={() => onNavigate('DASHBOARD')} className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:text-primary transition-colors">
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
          <h1 className="text-xl font-black text-slate-900">راحتي الأسبوعية</h1>
        </div>
        <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
          <span className="material-symbols-outlined">calendar_month</span>
        </div>
      </header>

      <main className="flex-1 p-4 space-y-6">
        {loading && !assignment ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="size-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">جاري تحميل البيانات...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-100 rounded-3xl p-8 text-center">
            <div className="size-16 bg-red-100 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-3xl">error</span>
            </div>
            <p className="text-red-900 font-black mb-2">{error}</p>
            <button 
              onClick={fetchMyRest}
              className="text-xs font-black text-red-500 uppercase tracking-widest hover:underline"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : !assignment ? (
          <div className="bg-white rounded-[2.5rem] p-10 shadow-youth border border-slate-100 text-center">
            <div className="size-20 bg-slate-50 text-slate-300 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <span className="material-symbols-outlined text-5xl">event_busy</span>
            </div>
            <h2 className="text-xl font-black text-slate-900 mb-2">لا توجد راحة محددة</h2>
            <p className="text-slate-500 text-sm font-bold leading-relaxed">
              لم يتم تعيين أي راحة أسبوعية لك بعد لهذا الأسبوع. سيصلك إشعار فور قيام المسؤول بتوزيع الراحات.
            </p>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Main Card */}
            <div className="bg-white rounded-[2.5rem] p-8 shadow-youth border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16"></div>
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <span className="text-[10px] font-black text-primary uppercase tracking-widest bg-primary/5 px-3 py-1 rounded-lg mb-2 inline-block">الأسبوع الحالي</span>
                    <h2 className="text-2xl font-black text-slate-900">تفاصيل الراحة</h2>
                  </div>
                  <div className={`size-14 rounded-2xl flex items-center justify-center ${assignment.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-500' : 'bg-amber-50 text-amber-500'}`}>
                    <span className="material-symbols-outlined text-3xl">
                      {assignment.status === 'APPROVED' ? 'verified' : 'pending_actions'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="bg-slate-50 rounded-2xl p-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="size-12 rounded-xl bg-white shadow-sm flex items-center justify-center text-slate-400">
                        <span className="material-symbols-outlined">calendar_today</span>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">يوم الراحة</p>
                        <p className="text-lg font-black text-slate-900">{assignment.rest_date}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="size-12 rounded-xl bg-white shadow-sm flex items-center justify-center text-slate-400">
                        <span className="material-symbols-outlined">info</span>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">الحالة</p>
                        <p className={`text-lg font-black ${assignment.status === 'APPROVED' ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {assignment.status === 'APPROVED' ? 'تمت الموافقة' : 'في انتظار التأكيد'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {assignment.status === 'PENDING' && (
                  <button 
                    onClick={handleApprove}
                    disabled={loading}
                    className="w-full mt-8 h-16 bg-primary text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-youth hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
                  >
                    {loading ? (
                      <div className="size-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <span className="material-symbols-outlined">check_circle</span>
                        تأكيد استلام الراحة
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Info Card */}
            <div className="bg-emerald-50 rounded-3xl p-6 border border-emerald-100 flex gap-4">
              <div className="size-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">lightbulb</span>
              </div>
              <div>
                <h4 className="text-emerald-900 font-black text-sm mb-1">ملاحظة هامة</h4>
                <p className="text-emerald-700/80 text-xs font-bold leading-relaxed">
                  يرجى تأكيد استلام الراحة فور رؤيتها. في حال وجود أي طارئ يستدعي إلغاء الراحة، سيصلك تنبيه فوري من الإدارة.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="p-6 text-center">
        <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">نظام المراقبة الذكي • MORAKABA</p>
      </footer>
    </div>
  );
};

export default MyWeeklyRest;
