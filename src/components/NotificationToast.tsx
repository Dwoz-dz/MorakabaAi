import React, { useEffect, useState } from 'react';
import { notificationService, Notification } from '../services/notificationService';
import { supabase } from '../lib/supabase';

const NotificationToast: React.FC = () => {
  const [activeNotification, setActiveNotification] = useState<{ title: string; message: string; type?: string } | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const fetchUserInfo = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Check if admin (this is a simple check, in real app would use roles/claims)
        setIsAdmin(user.email?.includes('admin') || false);

        const { data: employee } = await supabase
          .from('employees')
          .select('id')
          .eq('email', user.email)
          .single();
        if (employee) setEmployeeId(employee.id);
      }
    };
    fetchUserInfo();

    // 1. Subscribe to notifications
    const notifSubscription = notificationService.subscribeToNotifications((payload) => {
      if (payload.eventType === 'INSERT' && payload.new.status === 'SENT') {
        const newNotif = payload.new as Notification;
        
        // Show if it's for everyone OR specifically for this employee OR if user is admin
        const isForMe = newNotif.target === 'ALL' || (employeeId && newNotif.employee_id === employeeId) || isAdmin;
        
        if (isForMe) {
          setActiveNotification({
            title: newNotif.title,
            message: newNotif.message,
            type: 'NOTIFICATION'
          });
          setIsVisible(true);
          setTimeout(() => setIsVisible(false), 5000);
        }
      }
    });

    // 2. Subscribe to activity logs (for admins to see new weapon checks)
    const activitySubscription = supabase
      .channel('activity_logs_realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'activity_logs' },
        (payload) => {
          if (isAdmin && payload.new.type === 'WEAPON') {
            setActiveNotification({
              title: payload.new.title,
              message: payload.new.description,
              type: 'ACTIVITY'
            });
            setIsVisible(true);
            setTimeout(() => setIsVisible(false), 5000);
          }
        }
      )
      .subscribe();

    return () => {
      notifSubscription.unsubscribe();
      activitySubscription.unsubscribe();
    };
  }, [employeeId, isAdmin]);

  if (!activeNotification || !isVisible) return null;

  const isActivity = activeNotification.type === 'ACTIVITY';

  return (
    <div className="fixed top-4 left-4 right-4 z-[100] animate-in fade-in slide-in-from-top-4 duration-500">
      <div className={`bg-white/90 backdrop-blur-xl border rounded-3xl p-5 shadow-glass flex items-start gap-4 ${isActivity ? 'border-amber-200' : 'border-primary/20'}`}>
        <div className={`size-12 rounded-2xl flex items-center justify-center shrink-0 ${isActivity ? 'bg-amber-100 text-amber-600' : 'bg-primary/10 text-primary'}`}>
          <span className="material-symbols-outlined text-2xl">{isActivity ? 'military_tech' : 'campaign'}</span>
        </div>
        <div className="flex-1 min-w-0 text-right">
          <div className="flex items-center justify-between mb-1 flex-row-reverse">
            <h4 className="text-sm font-black text-slate-900 truncate">{activeNotification.title}</h4>
            <span className={`text-[8px] font-black px-2 py-0.5 rounded-lg uppercase tracking-widest ${isActivity ? 'bg-amber-50 text-amber-600' : 'bg-primary/5 text-primary'}`}>
              {isActivity ? 'فحص جديد' : 'تنبيه جديد'}
            </span>
          </div>
          <p className="text-xs font-bold text-slate-500 line-clamp-2 leading-relaxed">
            {activeNotification.message}
          </p>
        </div>
        <button 
          onClick={() => setIsVisible(false)}
          className="p-1 text-slate-300 hover:text-slate-500"
        >
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>
    </div>
  );
};

export default NotificationToast;
