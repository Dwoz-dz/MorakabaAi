import React, { useState, useEffect } from 'react';
import { NavigationProps } from '../types';
import { employeeService, Employee, EmployeeLog } from '../services/employeeService';
import { motion, AnimatePresence } from 'motion/react';

const EmployeeManagement: React.FC<NavigationProps> = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('الكل');
  const [sortBy, setSortBy] = useState<'name' | 'rank' | 'status'>('name');
  const [showActionModal, setShowActionModal] = useState<{ id: string; name: string } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState<{ id: string; name: string } | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [history, setHistory] = useState<EmployeeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [newEmployee, setNewEmployee] = useState({ name: '', email: '', rank: '', group_name: 'KHALIL 21' });

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const data = await employeeService.getEmployees();
      setEmployees(data);
    } catch (error) {
      console.error('Error fetching employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async (id: string, name: string) => {
    try {
      setHistoryLoading(true);
      setShowHistoryModal({ id, name });
      const data = await employeeService.getEmployeeHistory(id);
      setHistory(data);
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: Employee['status']) => {
    try {
      await employeeService.updateEmployeeStatus(id, status);
      await fetchEmployees();
      setShowActionModal(null);
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    try {
      await employeeService.deleteEmployee(id);
      await fetchEmployees();
      setShowActionModal(null);
    } catch (error) {
      console.error('Error deleting employee:', error);
    }
  };

  const handlePromote = async (id: string) => {
    const newRank = prompt('أدخل الرتبة الجديدة:');
    if (!newRank) return;
    try {
      await employeeService.promoteEmployee(id, newRank);
      await fetchEmployees();
      setShowActionModal(null);
    } catch (error) {
      console.error('Error promoting employee:', error);
    }
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await employeeService.addEmployee({
        ...newEmployee,
        role: 'MEMBER'
      });
      await fetchEmployees();
      setShowAddModal(false);
      setNewEmployee({ name: '', email: '', rank: '', group_name: 'KHALIL 21' });
    } catch (error) {
      console.error('Error adding employee:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployees = employees
    .filter(emp => 
      (activeFilter === 'الكل' || emp.group_name === activeFilter) &&
      (emp.name.toLowerCase().includes(searchQuery.toLowerCase()) || emp.rank.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'rank') return a.rank.localeCompare(b.rank);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return 0;
    });

  return (
    <div className="bg-bg-light font-arabic text-slate-900 min-h-screen flex flex-col relative overflow-x-hidden pb-32">
      {/* Premium Background Gradients */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -mr-64 -mt-64 z-0"></div>
      <div className="fixed bottom-0 left-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] -ml-64 -mb-64 z-0"></div>

      <header className="p-6 flex flex-col gap-6 bg-white/70 backdrop-blur-xl sticky top-0 z-40 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => onNavigate('DASHBOARD')} className="size-10 rounded-xl bg-slate-50 text-slate-400 hover:text-primary transition-colors flex items-center justify-center">
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
            <div>
              <h1 className="text-xl font-black text-slate-900">إدارة الموظفين</h1>
              <p className="text-[10px] font-bold text-primary uppercase tracking-widest">TEAM MANAGEMENT</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="h-10 px-3 rounded-xl bg-slate-50 text-[10px] font-black text-slate-500 border-none outline-none appearance-none"
            >
              <option value="name">الاسم</option>
              <option value="rank">الرتبة</option>
              <option value="status">الحالة</option>
            </select>
            <button onClick={() => onNavigate('NEW_NOTIFICATION')} className="size-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-premium">
              <span className="material-symbols-outlined">campaign</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="relative">
            <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">search</span>
            <input 
              type="text"
              placeholder="بحث عن موظف..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-14 pr-12 pl-4 rounded-2xl bg-white border border-slate-100 text-sm font-bold outline-none focus:border-primary transition-all shadow-sm"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {['الكل', 'KHALIL 21', 'KHALIL 22', 'فرقة البحث والوقاية'].map((filter) => (
              <button 
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`flex-none px-5 py-2.5 rounded-xl text-[10px] font-black transition-all ${activeFilter === filter ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-white text-slate-400 border border-slate-100 hover:text-slate-600'}`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="p-6 space-y-4 relative z-10">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">قائمة الفريق ({filteredEmployees.length})</h3>
          <button onClick={fetchEmployees} className="text-[10px] font-black text-primary uppercase tracking-widest">تحديث</button>
        </div>

        <div className="space-y-4">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 opacity-30">
              <div className="size-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
              <p className="text-xs font-bold">جاري تحميل البيانات...</p>
            </div>
          ) : filteredEmployees.length > 0 ? (
            <AnimatePresence mode="popLayout">
              {filteredEmployees.map((emp, idx) => (
                <motion.div 
                  key={emp.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-premium group"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="size-16 rounded-2xl bg-slate-50 overflow-hidden flex items-center justify-center text-slate-300 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                        {emp.avatar ? (
                          <img src={emp.avatar} alt={emp.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="material-symbols-outlined text-4xl">person</span>
                        )}
                      </div>
                      <div className={`absolute -bottom-1 -right-1 size-5 rounded-full border-4 border-white shadow-sm ${getStatusColor(emp.status)}`}></div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-base font-black text-slate-900">{emp.name}</h4>
                        <span className={`text-[8px] font-black px-2 py-1 rounded-lg uppercase tracking-widest ${getStatusBadge(emp.status)}`}>
                          {getStatusLabel(emp.status)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] font-bold text-slate-400">{emp.rank}</span>
                        <span className="size-1 bg-slate-200 rounded-full"></span>
                        <span className="text-[10px] font-black text-primary uppercase">{emp.group_name}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-5 pt-5 border-t border-slate-50">
                    <button 
                      onClick={() => onNavigate('NEW_NOTIFICATION')}
                      className="flex-1 h-12 rounded-xl bg-primary/5 text-primary text-[10px] font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-sm">send</span>
                      إرسال تنبيه
                    </button>
                    <button 
                      onClick={() => setShowActionModal({ id: emp.id, name: emp.name })}
                      className="size-12 rounded-xl bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-slate-100 transition-all"
                    >
                      <span className="material-symbols-outlined">more_vert</span>
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="py-20 text-center bg-white rounded-[2.5rem] border border-slate-100 shadow-premium"
            >
              <div className="size-20 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                <span className="material-symbols-outlined text-4xl text-slate-200">person_off</span>
              </div>
              <p className="text-sm font-bold text-slate-400">لا يوجد موظفين حالياً</p>
            </motion.div>
          )}
        </div>
      </main>

      {/* Floating Action Button */}
      <button 
        onClick={() => setShowAddModal(true)}
        className="fixed bottom-28 left-6 size-16 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20 flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40"
      >
        <span className="material-symbols-outlined text-3xl">person_add</span>
      </button>

      {/* Action Modal */}
      <AnimatePresence>
        {showActionModal && (
          <div className="fixed inset-0 z-50 flex items-end justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowActionModal(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            ></motion.div>
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="w-full max-w-md bg-white rounded-[2.5rem] p-8 z-10 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-black text-slate-900">إجراءات: {showActionModal.name}</h2>
                <button onClick={() => setShowActionModal(null)} className="size-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <ActionButton icon="trending_up" label="ترقية" color="bg-primary" onClick={() => handlePromote(showActionModal.id)} />
                <ActionButton icon="history" label="السجل" color="bg-blue-500" onClick={() => fetchHistory(showActionModal.id, showActionModal.name)} />
                <ActionButton icon="block" label="تجميد" color="bg-amber-500" onClick={() => handleUpdateStatus(showActionModal.id, 'FROZEN')} />
                <ActionButton icon="delete_forever" label="فصل" color="bg-red-500" onClick={() => handleUpdateStatus(showActionModal.id, 'DISMISSED')} />
              </div>
              <button 
                onClick={() => handleDeleteEmployee(showActionModal.id)}
                className="w-full h-16 mt-6 rounded-2xl bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-widest border border-red-100"
              >
                حذف نهائي من النظام
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {showHistoryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistoryModal(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            ></motion.div>
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-white rounded-[2.5rem] p-8 z-10 shadow-2xl flex flex-col max-h-[70vh]"
            >
              <h2 className="text-xl font-black text-slate-900 mb-6">سجل نشاط: {showHistoryModal.name}</h2>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 no-scrollbar">
                {historyLoading ? (
                  <div className="py-10 flex justify-center"><div className="size-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin"></div></div>
                ) : history.length > 0 ? (
                  history.map((log) => (
                    <div key={log.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-black text-primary uppercase">{log.action}</span>
                        <span className="text-[8px] font-bold text-slate-400">{new Date(log.created_at).toLocaleDateString('ar-DZ')}</span>
                      </div>
                      <p className="text-xs font-bold text-slate-600">{log.details}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-center py-10 text-xs font-bold text-slate-400">لا يوجد نشاط مسجل</p>
                )}
              </div>
              <button onClick={() => setShowHistoryModal(null)} className="w-full h-14 mt-6 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase">إغلاق</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Employee Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-end justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            ></motion.div>
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="w-full max-w-md bg-white rounded-[2.5rem] p-8 z-10 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-black text-slate-900">إضافة موظف</h2>
                <button onClick={() => setShowAddModal(false)} className="size-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <form onSubmit={handleAddEmployee} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 pr-2">الاسم الكامل</label>
                  <input 
                    required
                    type="text"
                    value={newEmployee.name}
                    onChange={(e) => setNewEmployee({...newEmployee, name: e.target.value})}
                    className="w-full h-14 rounded-2xl bg-slate-50 border border-slate-100 px-4 text-sm font-bold outline-none focus:border-primary"
                    placeholder="أدخل الاسم..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 pr-2">البريد الإلكتروني</label>
                  <input 
                    required
                    type="email"
                    value={newEmployee.email}
                    onChange={(e) => setNewEmployee({...newEmployee, email: e.target.value})}
                    className="w-full h-14 rounded-2xl bg-slate-50 border border-slate-100 px-4 text-sm font-bold outline-none focus:border-primary"
                    placeholder="email@example.com"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 pr-2">الرتبة</label>
                    <input 
                      required
                      type="text"
                      value={newEmployee.rank}
                      onChange={(e) => setNewEmployee({...newEmployee, rank: e.target.value})}
                      className="w-full h-14 rounded-2xl bg-slate-50 border border-slate-100 px-4 text-sm font-bold outline-none focus:border-primary"
                      placeholder="الرتبة"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 pr-2">الفرقة</label>
                    <select 
                      value={newEmployee.group_name}
                      onChange={(e) => setNewEmployee({...newEmployee, group_name: e.target.value})}
                      className="w-full h-14 rounded-2xl bg-slate-50 border border-slate-100 px-4 text-sm font-bold outline-none focus:border-primary appearance-none"
                    >
                      <option value="KHALIL 21">KHALIL 21</option>
                      <option value="KHALIL 22">KHALIL 22</option>
                      <option value="فرقة البحث والوقاية">فرقة البحث والوقاية</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn-primary w-full h-16 mt-4">إضافة الموظف</button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ActionButton: React.FC<{ icon: string; label: string; color: string; onClick: () => void }> = ({ icon, label, color, onClick }) => (
  <button 
    onClick={onClick}
    className="flex flex-col items-center justify-center p-6 rounded-3xl bg-slate-50 border border-slate-100 group hover:border-primary/20 transition-all gap-3"
  >
    <div className={`size-12 rounded-2xl ${color} flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform`}>
      <span className="material-symbols-outlined text-2xl">{icon}</span>
    </div>
    <span className="text-[10px] font-black uppercase tracking-widest text-slate-900">{label}</span>
  </button>
);

const getStatusColor = (status: Employee['status']) => {
  switch (status) {
    case 'APPROVED': return 'bg-emerald-500';
    case 'PENDING': return 'bg-primary/50';
    case 'FROZEN': return 'bg-amber-500';
    case 'DISMISSED': return 'bg-red-500';
    case 'REJECTED': return 'bg-red-300';
    default: return 'bg-slate-400';
  }
};

const getStatusBadge = (status: Employee['status']) => {
  switch (status) {
    case 'APPROVED': return 'bg-emerald-50 text-emerald-600';
    case 'PENDING': return 'bg-primary/10 text-primary';
    case 'FROZEN': return 'bg-amber-50 text-amber-600';
    case 'DISMISSED': return 'bg-red-50 text-red-600';
    case 'REJECTED': return 'bg-red-50 text-red-400';
    default: return 'bg-slate-50 text-slate-400';
  }
};

const getStatusLabel = (status: Employee['status']) => {
  switch (status) {
    case 'APPROVED': return 'نشط';
    case 'PENDING': return 'انتظار';
    case 'FROZEN': return 'مجمد';
    case 'DISMISSED': return 'مفصول';
    case 'REJECTED': return 'مرفوض';
    default: return 'غير معروف';
  }
};

export default EmployeeManagement;
