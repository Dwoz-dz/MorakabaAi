import React, { useState, useEffect } from 'react';
import { NavigationProps } from '../types';
import { weeklyRestService, EmployeeRestStats, WeeklyRestAssignment } from '../services/weeklyRestService';

const WeeklyRest: React.FC<NavigationProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'SELECTION' | 'HISTORY'>('SELECTION');
  const [employees, setEmployees] = useState<EmployeeRestStats[]>([]);
  const [history, setHistory] = useState<WeeklyRestAssignment[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [stats, logs] = await Promise.all([
        weeklyRestService.getEmployeesWithRestStats(),
        weeklyRestService.getRestHistory()
      ]);
      setEmployees(stats);
      setHistory(logs);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleEmployee = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else {
      if (selectedIds.length >= 6) {
        alert('يمكنك اختيار 6 موظفين كحد أقصى في المرة الواحدة');
        return;
      }
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleConfirmRest = async () => {
    if (selectedIds.length === 0) return;
    
    try {
      setSaving(true);
      const nextWeekend = getNextWeekend();
      await weeklyRestService.assignRest(selectedIds, nextWeekend);
      setShowSuccess(true);
      setSelectedIds([]);
      await fetchData();
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error('Error assigning rest:', error);
      alert('حدث خطأ أثناء حفظ البيانات');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelRest = async (assignmentId: string, employeeName: string) => {
    try {
      setSaving(true);
      await weeklyRestService.cancelRest(assignmentId, employeeName);
      await fetchData();
      setConfirmCancel(null);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error('Error cancelling rest:', error);
      alert('فشل في إلغاء الراحة');
    } finally {
      setSaving(false);
    }
  };

  const getNextWeekend = () => {
    const d = new Date();
    d.setDate(d.getDate() + (5 + 7 - d.getDay()) % 7); // Next Friday
    return d.toLocaleDateString('ar-DZ', { day: 'numeric', month: 'long' });
  };

  return (
    <div className="bg-background-light font-display text-slate-900 min-h-screen flex flex-col">
      <header className="p-4 flex items-center gap-4 bg-white border-b border-slate-100 sticky top-0 z-50">
        <button onClick={() => onNavigate('DASHBOARD')} className="p-2 rounded-lg bg-primary/5 text-primary">
          <span className="material-symbols-outlined">arrow_forward</span>
        </button>
        <div>
          <h1 className="text-xl font-black text-slate-900">الراحة الأسبوعية</h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">نظام العدالة في توزيع العطل</p>
        </div>
      </header>

      <div className="flex p-4 gap-2">
        <button 
          onClick={() => setActiveTab('SELECTION')}
          className={`flex-1 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${activeTab === 'SELECTION' ? 'bg-primary text-white shadow-youth' : 'bg-white text-slate-400 border border-slate-100'}`}
        >
          تحديد الموظفين
        </button>
        <button 
          onClick={() => setActiveTab('HISTORY')}
          className={`flex-1 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${activeTab === 'HISTORY' ? 'bg-primary text-white shadow-youth' : 'bg-white text-slate-400 border border-slate-100'}`}
        >
          سجل الراحات
        </button>
      </div>

      <main className="p-4 space-y-6 pb-40">
        {showSuccess && (
          <div className="bg-emerald-500 text-white p-4 rounded-2xl flex items-center gap-3 shadow-youth animate-in fade-in slide-in-from-top-4">
            <span className="material-symbols-outlined">check_circle</span>
            <p className="text-xs font-black uppercase tracking-widest">تم إرسال التنبيهات للموظفين بنجاح</p>
          </div>
        )}

        {activeTab === 'SELECTION' ? (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl shadow-youth border border-slate-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="size-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                  <span className="material-symbols-outlined">balance</span>
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">مبدأ العدالة</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">الموظفون في الأعلى هم الأقل حصولاً على راحة</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">قائمة الموظفين</h3>
                <span className="text-[10px] font-black text-primary bg-primary/10 px-2 py-1 rounded-lg">
                  تم اختيار {selectedIds.length} موظفين
                </span>
              </div>

              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <div className="size-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">جاري التحقق من السجلات...</p>
                </div>
              ) : (
                employees.map((emp) => (
                  <EmployeeRestCard 
                    key={emp.id} 
                    employee={emp} 
                    selected={selectedIds.includes(emp.id)}
                    onToggle={() => toggleEmployee(emp.id)}
                  />
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">آخر التعيينات</h3>
            {history.length === 0 ? (
              <div className="bg-white p-10 rounded-3xl text-center border border-slate-100">
                <p className="text-xs font-bold text-slate-400">لا يوجد سجل حالياً</p>
              </div>
            ) : (
              history.map((log) => (
                <div key={log.id} className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="size-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400">
                      <span className="material-symbols-outlined">history</span>
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900">{log.employee_name}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{log.rest_date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">مكتمل</span>
                    <button 
                      onClick={() => setConfirmCancel({ id: log.id, name: log.employee_name })}
                      disabled={saving}
                      className="p-2 rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-100 transition-colors disabled:opacity-50"
                      title="إلغاء الراحة"
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Custom Confirmation Modal */}
        {confirmCancel && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
              <div className="size-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-3xl">warning</span>
              </div>
              <h3 className="text-lg font-black text-slate-900 mb-2">إلغاء الراحة الأسبوعية</h3>
              <p className="text-xs font-bold text-slate-500 leading-relaxed mb-6">
                هل أنت متأكد من إلغاء راحة الزميل <span className="text-slate-900">{confirmCancel.name}</span>؟ 
                سيتم إرسال تنبيه فوري له بالعودة للعمل لضرورة المصلحة.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setConfirmCancel(null)}
                  disabled={saving}
                  className="flex-1 h-12 rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-400 border border-slate-100 hover:bg-slate-50 transition-all"
                >
                  تراجع
                </button>
                <button 
                  onClick={() => handleCancelRest(confirmCancel.id, confirmCancel.name)}
                  disabled={saving}
                  className="flex-1 h-12 rounded-xl font-black text-[10px] uppercase tracking-widest bg-rose-500 text-white shadow-lg shadow-rose-200 hover:bg-rose-600 transition-all flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <div className="size-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    'تأكيد الإلغاء'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {activeTab === 'SELECTION' && (
        <footer className="fixed bottom-4 left-4 right-4 p-4 bg-white/80 backdrop-blur-md rounded-2xl border border-slate-100 shadow-glass z-50">
          <button 
            onClick={handleConfirmRest}
            disabled={selectedIds.length === 0 || saving}
            className="w-full h-14 bg-primary text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-youth flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {saving ? (
              <>
                <div className="size-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                جاري الإرسال...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-sm">send</span> 
                تأكيد الراحة لـ {selectedIds.length} موظفين
              </>
            )}
          </button>
        </footer>
      )}
    </div>
  );
};

const EmployeeRestCard: React.FC<{ 
  employee: EmployeeRestStats; 
  selected: boolean; 
  onToggle: () => void 
}> = ({ employee, selected, onToggle }) => (
  <div 
    onClick={onToggle}
    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${selected ? 'bg-primary/5 border-primary/20 shadow-sm' : 'bg-white border-slate-100 hover:border-slate-200'}`}
  >
    <div className="flex items-center gap-3">
      <div className={`size-10 rounded-xl flex items-center justify-center transition-colors ${selected ? 'bg-primary text-white' : 'bg-slate-50 text-slate-400'}`}>
        <span className="material-symbols-outlined">person</span>
      </div>
      <div>
        <div className="flex items-center gap-2">
          <p className="text-xs font-black text-slate-900">{employee.name}</p>
          <span className="text-[8px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded uppercase">{employee.rank}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{employee.group}</p>
          {employee.last_rest_date && (
            <p className="text-[8px] font-bold text-primary/70 flex items-center gap-1">
              <span className="material-symbols-outlined text-[10px]">history</span>
              آخر راحة: {employee.last_rest_date}
            </p>
          )}
        </div>
      </div>
    </div>
    
    <div className="flex items-center gap-4">
      <div className="text-left">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">عدد الراحات</p>
        <div className="flex items-center gap-1">
          <span className="text-xs font-black text-slate-900">{employee.rest_count}</span>
          <div className="flex gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={`size-1 rounded-full ${i < employee.rest_count ? 'bg-amber-400' : 'bg-slate-200'}`}></div>
            ))}
          </div>
        </div>
      </div>
      <div className={`size-6 rounded-lg border-2 flex items-center justify-center transition-all ${selected ? 'bg-primary border-primary' : 'bg-white border-slate-200'}`}>
        {selected && <span className="material-symbols-outlined text-white text-sm font-black">check</span>}
      </div>
    </div>
  </div>
);

const DayToggle: React.FC<{ name: string; date: string; checked: boolean; onChange: () => void }> = ({ name, date, checked, onChange }) => (
  <div onClick={onChange} className={`flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer ${checked ? 'bg-primary/5 border-primary/20 shadow-sm' : 'bg-white border-slate-100 hover:border-slate-200'}`}>
    <div className="flex items-center gap-3">
      <div className={`size-10 rounded-xl flex items-center justify-center transition-colors ${checked ? 'bg-primary text-white' : 'bg-slate-50 text-slate-400'}`}>
        <span className="material-symbols-outlined text-xl">calendar_today</span>
      </div>
      <div>
        <p className={`text-sm font-black ${checked ? 'text-slate-900' : 'text-slate-600'}`}>{name}</p>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{date}</p>
      </div>
    </div>
    <div className={`size-6 rounded-lg border-2 flex items-center justify-center transition-all ${checked ? 'bg-primary border-primary' : 'bg-white border-slate-200'}`}>
      {checked && <span className="material-symbols-outlined text-white text-sm font-black">check</span>}
    </div>
  </div>
);

export default WeeklyRest;
