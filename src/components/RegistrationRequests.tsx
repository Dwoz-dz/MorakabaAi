import React, { useEffect, useState } from 'react';
import { NavigationProps } from '../types';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'motion/react';

interface EmployeeRequest {
  id: string;
  name: string;
  email: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'DISMISSED' | 'FROZEN';
  created_at: string;
}

const RegistrationRequests: React.FC<NavigationProps> = ({ onNavigate }) => {
  const [requests, setRequests] = useState<EmployeeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [showSquadModal, setShowSquadModal] = useState<string | null>(null);
  const [selectedSquad, setSelectedSquad] = useState('KHALIL 21');

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRequests(data as EmployeeRequest[]);
    } catch (error) {
      console.error('Error fetching requests:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAction = async (id: string, status: 'APPROVED' | 'REJECTED', squad?: string) => {
    try {
      const updateData: any = { status };
      if (squad) {
        updateData.group_name = squad;
      }

      const { error } = await supabase
        .from('employees')
        .update(updateData)
        .eq('id', id);

      if (error) throw error;
      await fetchRequests();
      setShowSquadModal(null);
    } catch (error) {
      console.error(`Error ${status} request:`, error);
    }
  };

  const filteredRequests = requests.filter(r => r.status === filter);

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
            <h1 className="text-xl font-black text-slate-900">طلبات التسجيل</h1>
            <p className="text-[10px] font-bold text-primary uppercase tracking-widest">REGISTRATION REVIEW</p>
          </div>
        </div>
        <div className="bg-primary/10 text-primary text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest">
          {requests.filter(r => r.status === 'PENDING').length} طلب جديد
        </div>
      </header>

      <main className="flex-1 p-6 space-y-6 pb-32 relative z-10">
        <div className="flex gap-2 p-1.5 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <button 
            onClick={() => setFilter('PENDING')}
            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === 'PENDING' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:text-slate-600'}`}
          >
            الجديدة
          </button>
          <button 
            onClick={() => setFilter('APPROVED')}
            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === 'APPROVED' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:text-slate-600'}`}
          >
            المقبولة
          </button>
          <button 
            onClick={() => setFilter('REJECTED')}
            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === 'REJECTED' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:text-slate-600'}`}
          >
            المرفوضة
          </button>
        </div>

        <div className="space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="size-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
              <p className="text-xs font-bold text-slate-400">جاري تحميل الطلبات...</p>
            </div>
          ) : filteredRequests.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20 bg-white rounded-[2.5rem] border border-slate-100 shadow-premium"
            >
              <div className="size-20 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                <span className="material-symbols-outlined text-4xl text-slate-200">person_search</span>
              </div>
              <p className="text-sm font-bold text-slate-400">لا توجد طلبات في هذا القسم</p>
            </motion.div>
          ) : (
            <AnimatePresence mode="popLayout">
              {filteredRequests.map((request) => (
                <RequestCard 
                  key={request.id}
                  request={request}
                  onApprove={() => setShowSquadModal(request.id)}
                  onReject={() => handleAction(request.id, 'REJECTED')}
                />
              ))}
            </AnimatePresence>
          )}
        </div>
      </main>

      {/* Squad Selection Modal */}
      <AnimatePresence>
        {showSquadModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white w-full max-w-sm rounded-[2rem] p-6 shadow-premium border border-slate-100"
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined">group_add</span>
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">تعيين الفرقة</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ASSIGN SQUAD</p>
                </div>
              </div>

              <div className="space-y-4 mb-8">
                <label className="block text-sm font-bold text-slate-700">اختر الفرقة للموظف الجديد:</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">shield</span>
                  <select 
                    value={selectedSquad}
                    onChange={(e) => setSelectedSquad(e.target.value)}
                    className="w-full h-14 pr-12 pl-4 rounded-2xl bg-slate-50 border border-slate-100 text-sm font-bold outline-none focus:border-primary focus:bg-white transition-all appearance-none"
                  >
                    <option value="KHALIL 21">KHALIL 21</option>
                    <option value="KHALIL 22">KHALIL 22</option>
                    <option value="فرقة البحث والوقاية">فرقة البحث والوقاية</option>
                  </select>
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">expand_more</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => setShowSquadModal(null)}
                  className="flex-1 h-14 rounded-2xl bg-slate-50 text-slate-500 font-bold hover:bg-slate-100 transition-colors"
                >
                  إلغاء
                </button>
                <button 
                  onClick={() => showSquadModal && handleAction(showSquadModal, 'APPROVED', selectedSquad)}
                  className="flex-1 h-14 rounded-2xl bg-primary text-white font-bold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all"
                >
                  موافق
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="fixed bottom-6 left-6 right-6 z-50 h-20 bg-white/80 backdrop-blur-2xl rounded-[2rem] border border-slate-100 shadow-premium flex items-center justify-around px-4">
        <button onClick={() => onNavigate('DASHBOARD')} className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-600 transition-all">
          <span className="material-symbols-outlined text-2xl">grid_view</span>
          <span className="text-[8px] font-black uppercase tracking-widest">الرئيسية</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-primary transition-all">
          <span className="material-symbols-outlined text-2xl font-fill">person_add</span>
          <span className="text-[8px] font-black uppercase tracking-widest">الطلبات</span>
          <motion.div layoutId="nav-dot" className="size-1 bg-primary rounded-full mt-0.5" />
        </button>
        <button onClick={() => onNavigate('SETTINGS')} className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-600 transition-all">
          <span className="material-symbols-outlined text-2xl">settings</span>
          <span className="text-[8px] font-black uppercase tracking-widest">الإعدادات</span>
        </button>
      </nav>
    </div>
  );
};

const RequestCard: React.FC<{ 
  request: EmployeeRequest; 
  onApprove: () => void; 
  onReject: () => void;
}> = ({ request, onApprove, onReject }) => (
  <motion.div 
    layout
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.95 }}
    className="bg-white rounded-[2rem] border border-slate-100 shadow-premium overflow-hidden group hover:border-primary/20 transition-all"
  >
    <div className="p-6 flex items-center gap-4">
      <div className="size-14 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
        <span className="material-symbols-outlined text-3xl">person</span>
      </div>
      <div className="flex-1">
        <div className="flex justify-between items-start">
          <h3 className="font-black text-slate-900 text-sm">{request.name}</h3>
          <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">
            {request.created_at ? new Date(request.created_at).toLocaleDateString('ar-SA') : ''}
          </span>
        </div>
        <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{request.email}</p>
      </div>
    </div>
    {request.status === 'PENDING' && (
      <div className="flex p-3 gap-3 bg-slate-50/50 border-t border-slate-100">
        <button 
          onClick={onApprove}
          className="flex-1 py-3.5 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 transition-all active:scale-95"
        >
          قبول الطلب
        </button>
        <button 
          onClick={onReject}
          className="flex-1 py-3.5 rounded-xl bg-white text-red-500 border border-red-100 text-[10px] font-black uppercase tracking-widest hover:bg-red-50 transition-all active:scale-95"
        >
          رفض
        </button>
      </div>
    )}
  </motion.div>
);

export default RegistrationRequests;
