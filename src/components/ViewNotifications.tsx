import React, { useEffect, useState } from 'react';
import { NavigationProps } from '../types';
import { notificationService, Notification } from '../services/notificationService';
import { supabase } from '../lib/supabase';
import { motion } from 'motion/react';

const ViewNotifications: React.FC<NavigationProps> = ({ onNavigate, employeeId }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const data = await notificationService.getNotifications(employeeId || undefined);
      // Filter only sent notifications
      setNotifications(data.filter(n => n.status === 'SENT'));
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    
    const subscription = notificationService.subscribeToNotifications(() => {
      fetchNotifications();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [employeeId]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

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
            <h1 className="text-xl font-black text-slate-900">تنبيهات المسؤول</h1>
            <p className="text-[10px] font-bold text-primary uppercase tracking-widest">VIEW NOTIFICATIONS</p>
          </div>
        </div>
      </header>

      <main className="flex-1 p-6 space-y-6 relative z-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-30">
            <div className="size-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">جاري التحميل...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-[2.5rem] border border-slate-100 shadow-premium">
            <div className="size-20 bg-slate-50 rounded-[2rem] flex items-center justify-center text-slate-200 mb-6">
              <span className="material-symbols-outlined text-5xl">notifications_off</span>
            </div>
            <h3 className="text-slate-900 font-black mb-2">لا توجد تنبيهات</h3>
            <p className="text-slate-400 text-xs font-bold px-8">لم يتم إرسال أي تنبيهات من قبل المسؤول بعد.</p>
          </div>
        ) : (
          notifications.map((notification) => (
            <motion.div 
              key={notification.id} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => !notification.is_read && handleMarkAsRead(notification.id)}
              className={`bg-white p-6 rounded-[2.5rem] border transition-all cursor-pointer relative overflow-hidden group ${
                notification.is_read ? 'border-slate-100 opacity-75' : 'border-primary/20 shadow-premium ring-1 ring-primary/5'
              }`}
            >
              {!notification.is_read && (
                <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl -mr-12 -mt-12"></div>
              )}
              
              <div className="flex items-start justify-between mb-4 relative z-10">
                <div className="flex items-center gap-4">
                  <div className={`size-12 rounded-2xl flex items-center justify-center transition-colors ${
                    notification.is_read ? 'bg-slate-50 text-slate-400' : 'bg-primary/10 text-primary'
                  }`}>
                    <span className="material-symbols-outlined text-2xl">{notification.is_read ? 'drafts' : 'campaign'}</span>
                  </div>
                  <div>
                    <h4 className={`text-sm font-black ${notification.is_read ? 'text-slate-500' : 'text-slate-900'}`}>
                      {notification.title}
                    </h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                      {new Date(notification.created_at).toLocaleDateString('ar-SA')}
                    </p>
                  </div>
                </div>
                {!notification.is_read && (
                  <span className="size-2.5 bg-primary rounded-full animate-pulse shadow-lg shadow-primary/50"></span>
                )}
              </div>
              <p className={`text-xs leading-relaxed relative z-10 ${notification.is_read ? 'text-slate-400 font-medium' : 'text-slate-600 font-bold'}`}>
                {notification.message}
              </p>
            </motion.div>
          ))
        )}
      </main>
    </div>
  );
};

export default ViewNotifications;
