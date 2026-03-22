import React, { useState, useEffect } from 'react';
import { NavigationProps } from '../types';
import { activityService, Activity } from '../services/activityService';
import { motion } from 'motion/react';

const ActivityLog: React.FC<NavigationProps> = ({ onNavigate }) => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      const data = await activityService.getActivities();
      setActivities(data);
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  const groupActivitiesByDate = (activities: Activity[]) => {
    const groups: { [key: string]: Activity[] } = {};
    activities.forEach(activity => {
      const date = new Date(activity.created_at).toLocaleDateString('ar-DZ', { day: 'numeric', month: 'long', year: 'numeric' });
      if (!groups[date]) groups[date] = [];
      groups[date].push(activity);
    });
    return groups;
  };

  const groupedActivities = groupActivitiesByDate(activities);

  return (
    <div className="bg-bg-light font-arabic text-slate-900 min-h-screen flex flex-col relative overflow-x-hidden pb-32">
      {/* Premium Background Gradients */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -mr-64 -mt-64 z-0"></div>
      <div className="fixed bottom-0 left-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] -ml-64 -mb-64 z-0"></div>

      <header className="p-6 flex items-center justify-between bg-white/70 backdrop-blur-xl border-b border-slate-100 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <button onClick={() => onNavigate('DASHBOARD')} className="size-10 rounded-xl bg-slate-50 text-slate-400 hover:text-primary transition-colors flex items-center justify-center">
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
          <div>
            <h1 className="text-xl font-black text-slate-900">سجل النشاطات</h1>
            <p className="text-[10px] font-bold text-primary uppercase tracking-widest">ACTIVITY LOG</p>
          </div>
        </div>
        <button onClick={fetchActivities} className="size-10 rounded-xl bg-slate-50 text-slate-400 hover:text-primary flex items-center justify-center transition-colors">
          <span className="material-symbols-outlined">refresh</span>
        </button>
      </header>

      <main className="p-6 space-y-8 relative z-10">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-primary p-8 rounded-[2.5rem] shadow-premium relative overflow-hidden"
        >
          <div className="absolute top-[-20px] left-[-20px] size-40 bg-white/10 rounded-full blur-3xl"></div>
          <div className="relative z-10">
            <p className="text-white/70 text-[10px] font-black uppercase tracking-widest mb-2">إجمالي العمليات</p>
            <h2 className="text-4xl font-black text-white">{activities.length} <span className="text-lg font-bold opacity-60">عملية</span></h2>
          </div>
          <div className="absolute bottom-6 left-6 size-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-3xl">history</span>
          </div>
        </motion.div>

        <div className="space-y-8">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 opacity-30">
              <div className="size-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
              <p className="text-xs font-bold">جاري تحميل السجل...</p>
            </div>
          ) : Object.keys(groupedActivities).length > 0 ? (
            Object.entries(groupedActivities).map(([date, items], groupIdx) => (
              <div key={date} className="space-y-6">
                <div className="flex items-center gap-4">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{date}</span>
                  <div className="h-px w-full bg-slate-100"></div>
                </div>
                <div className="space-y-4">
                  {items.map((item, idx) => (
                    <motion.div 
                      key={item.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: (groupIdx * 0.1) + (idx * 0.05) }}
                    >
                      <LogItem 
                        time={new Date(item.created_at).toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })}
                        title={item.title}
                        desc={item.description}
                        icon={item.icon}
                        iconColor={item.icon_color}
                      />
                    </motion.div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="py-20 text-center bg-white rounded-[2.5rem] border border-slate-100 shadow-premium"
            >
              <div className="size-20 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                <span className="material-symbols-outlined text-4xl text-slate-200">history</span>
              </div>
              <p className="text-sm font-bold text-slate-400">لا توجد نشاطات مسجلة</p>
            </motion.div>
          )}
        </div>
      </main>

      <nav className="fixed bottom-6 left-6 right-6 z-50 h-20 bg-white/80 backdrop-blur-2xl rounded-[2rem] border border-slate-100 shadow-premium flex items-center justify-around px-4">
        <button onClick={() => onNavigate('DASHBOARD')} className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-600 transition-all">
          <span className="material-symbols-outlined text-2xl">grid_view</span>
          <span className="text-[8px] font-black uppercase tracking-widest">الرئيسية</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-primary transition-all">
          <span className="material-symbols-outlined text-2xl font-fill">history</span>
          <span className="text-[8px] font-black uppercase tracking-widest">السجل</span>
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

const LogItem: React.FC<{ time: string; title: string; desc: string; icon: string; iconColor: string }> = ({ time, title, desc, icon, iconColor }) => (
  <div className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-premium flex gap-4">
    <div className={`size-12 rounded-2xl ${iconColor} flex items-center justify-center text-white shadow-lg shrink-0`}>
      <span className="material-symbols-outlined text-2xl">{icon}</span>
    </div>
    <div className="flex-1">
      <div className="flex justify-between items-start mb-1">
        <h4 className="font-black text-slate-900 text-sm">{title}</h4>
        <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">{time}</span>
      </div>
      <p className="text-xs text-slate-500 leading-relaxed font-bold">{desc}</p>
    </div>
  </div>
);

export default ActivityLog;
