import React, { useState, useEffect } from 'react';
import { NavigationProps } from '../types';
import { employeeService } from '../services/employeeService';
import { notificationService } from '../services/notificationService';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'motion/react';

const Dashboard: React.FC<NavigationProps> = ({ onNavigate, userRole, employeeId }) => {
  const [stats, setStats] = useState({
    employees: 0,
    notifications: 0
  });
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState<string>('');

  const isAdmin = userRole === 'ADMIN';

  const fetchStats = async () => {
    try {
      setLoading(true);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserName(user.user_metadata?.full_name || (isAdmin ? 'المسؤول العام' : 'موظف'));
        
        if (!isAdmin && employeeId) {
          const count = await notificationService.getUnreadCount(employeeId);
          setUnreadCount(count);
        }
      }

      const [employees, notifications] = await Promise.all([
        employeeService.getEmployees(),
        notificationService.getNotifications(isAdmin ? undefined : employeeId || undefined)
      ]);
      
      setStats({
        employees: employees.length,
        notifications: notifications.length
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    
    const subscription = notificationService.subscribeToNotifications(() => {
      fetchStats();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isAdmin, employeeId]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-bg-light font-arabic overflow-x-hidden">
      {/* Premium Background Gradients */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -mr-64 -mt-64 z-0"></div>
      <div className="fixed bottom-0 left-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] -ml-64 -mb-64 z-0"></div>

      {/* Header */}
      <header className="flex flex-col gap-4 bg-white/80 backdrop-blur-md p-5 sticky top-0 z-50 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg">
              <span className="material-symbols-outlined text-xl">shield</span>
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">MORAKABA</p>
              <h1 className="text-lg font-black text-slate-900 leading-none">الرئيسية</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => !isAdmin && onNavigate('VIEW_NOTIFICATIONS')}
              className="relative size-10 flex items-center justify-center rounded-xl bg-slate-50 border border-slate-100 active:scale-90 transition-all"
            >
              <span className="material-symbols-outlined text-slate-500 text-xl">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 size-3.5 bg-red-500 text-white text-[7px] font-black rounded-full flex items-center justify-center border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <div className="size-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden">
              <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=random`} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 p-5 space-y-6 pb-10">
        {/* Welcome Section */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-0.5"
        >
          <h2 className="text-xl font-black text-slate-900">مرحباً، {userName.split(' ')[0]} 👋</h2>
          <p className="text-xs font-bold text-slate-400">لديك {unreadCount} تنبيهات جديدة اليوم</p>
        </motion.div>

        {/* Stats Grid */}
        <motion.section 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 gap-4"
        >
          <motion.div variants={itemVariants} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-premium relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl -mr-12 -mt-12 group-hover:bg-primary/10 transition-colors"></div>
            <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-4">
              <span className="material-symbols-outlined text-2xl">group</span>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">الموظفين</p>
            <p className="text-3xl font-black text-slate-900">{loading ? '...' : stats.employees}</p>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-premium relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-full blur-2xl -mr-12 -mt-12 group-hover:bg-accent/10 transition-colors"></div>
            <div className="size-12 rounded-2xl bg-accent/10 flex items-center justify-center text-accent mb-4">
              <span className="material-symbols-outlined text-2xl">campaign</span>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">التنبيهات</p>
            <p className="text-3xl font-black text-slate-900">{loading ? '...' : stats.notifications}</p>
          </motion.div>
        </motion.section>

        {/* Services Section */}
        <section className="space-y-6 pb-32">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">الخدمات الذكية</h3>
            <div className="h-px flex-1 mx-4 bg-slate-100"></div>
          </div>

          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-2 gap-4"
          >
            {isAdmin && <ServiceCard icon="manage_accounts" title="إدارة الموظفين" color="bg-blue-500" onClick={() => onNavigate('EMPLOYEE_MANAGEMENT')} />}
            {isAdmin && <ServiceCard icon="person_add" title="طلبات التسجيل" color="bg-indigo-500" onClick={() => onNavigate('REGISTRATION_REQUESTS')} />}
            <ServiceCard 
              icon="event_available" 
              title={isAdmin ? "الراحة الأسبوعية" : "راحتي الأسبوعية"} 
              color="bg-emerald-500"
              onClick={() => onNavigate(isAdmin ? 'WEEKLY_REST' : 'MY_WEEKLY_REST')} 
            />
            <ServiceCard icon="security" title="فحص الأسلحة" color="bg-rose-500" onClick={() => onNavigate('WEAPON_CHECK')} />
            <ServiceCard icon="local_gas_station" title="تتبع الوقود" color="bg-amber-500" onClick={() => onNavigate('FUEL_TRACKING')} />
            {isAdmin ? (
              <ServiceCard icon="send" title="إرسال تعميم" color="bg-violet-500" onClick={() => onNavigate('NEW_NOTIFICATION')} />
            ) : (
              <ServiceCard 
                icon="notifications_active" 
                title="التنبيهات" 
                color="bg-violet-500"
                onClick={() => onNavigate('VIEW_NOTIFICATIONS')} 
                badge={unreadCount > 0 ? unreadCount : undefined}
              />
            )}
            <ServiceCard icon="history" title="سجل النشاط" color="bg-slate-500" onClick={() => onNavigate('ACTIVITY_LOG')} />
            <ServiceCard icon="settings_suggest" title="الإعدادات" color="bg-slate-400" onClick={() => onNavigate('SETTINGS')} />
          </motion.div>
        </section>
      </main>

      {/* Futuristic Bottom Navigation */}
      <nav className="fixed bottom-6 left-6 right-6 z-50 h-20 bg-white/80 backdrop-blur-2xl rounded-[2rem] border border-slate-100 shadow-premium flex items-center justify-around px-4">
        <NavButton active icon="grid_view" label="الرئيسية" />
        <NavButton icon="analytics" label="التقارير" onClick={() => onNavigate('ACTIVITY_LOG')} />
        <div className="relative -top-8">
          <button 
            onClick={() => onNavigate('FUEL_TRACKING')}
            className="size-16 bg-gradient-to-br from-primary to-primary-dark rounded-2xl shadow-premium flex items-center justify-center text-white active:scale-90 transition-all border-4 border-white"
          >
            <span className="material-symbols-outlined text-3xl">add</span>
          </button>
        </div>
        <NavButton icon="groups" label="الفريق" onClick={() => onNavigate(isAdmin ? 'EMPLOYEE_MANAGEMENT' : 'REGISTRATION_REQUESTS')} />
        <NavButton icon="account_circle" label="حسابي" onClick={() => onNavigate('SETTINGS')} />
      </nav>
    </div>
  );
};

const ServiceCard: React.FC<{ icon: string; title: string; color: string; onClick: () => void; badge?: number }> = ({ icon, title, color, onClick, badge }) => (
  <motion.button 
    variants={{
      hidden: { opacity: 0, scale: 0.9 },
      visible: { opacity: 1, scale: 1 }
    }}
    onClick={onClick} 
    className="group relative bg-white p-6 rounded-[2rem] border border-slate-100 shadow-premium flex flex-col items-center text-center gap-4 transition-all hover:border-primary/20 active:scale-95"
  >
    <div className={`size-14 rounded-2xl ${color} flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform relative`}>
      <span className="material-symbols-outlined text-2xl">{icon}</span>
      {badge !== undefined && (
        <span className="absolute -top-2 -right-2 size-6 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white animate-pulse">
          {badge}
        </span>
      )}
    </div>
    <p className="text-slate-900 text-xs font-black leading-tight">{title}</p>
  </motion.button>
);

const NavButton: React.FC<{ icon: string; label: string; active?: boolean; onClick?: () => void }> = ({ icon, label, active, onClick }) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-primary' : 'text-slate-400 hover:text-slate-600'}`}>
    <span className={`material-symbols-outlined text-2xl ${active ? 'font-fill' : ''}`}>{icon}</span>
    <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
    {active && <motion.div layoutId="nav-dot" className="size-1 bg-primary rounded-full mt-0.5" />}
  </button>
);

export default Dashboard;
