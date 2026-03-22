import { supabase } from '../lib/supabase';
import { activityService } from './activityService';

export interface Notification {
  id: string;
  employee_id?: string;
  title: string;
  message: string;
  target: 'ALL' | 'KHALIL21' | 'KHALIL29' | 'SEARCH_TEAM' | 'EMPLOYEE';
  status: 'SENT' | 'DRAFT';
  is_read?: boolean;
  created_at: string;
}

export const notificationService = {
  async sendNotification(notification: Omit<Notification, 'id' | 'created_at' | 'status'>) {
    const { data, error } = await supabase
      .from('notifications')
      .insert([{ ...notification, status: 'SENT' }])
      .select();
    
    if (error) throw error;

    await activityService.logActivity({
      title: 'إرسال تنبيه',
      description: `تم إرسال تنبيه: ${notification.title}`,
      type: 'NOTIFICATION',
      icon: 'campaign',
      icon_color: 'bg-primary'
    });

    return data[0] as Notification;
  },

  async saveDraft(notification: Omit<Notification, 'id' | 'created_at' | 'status'>) {
    const { data, error } = await supabase
      .from('notifications')
      .insert([{ ...notification, status: 'DRAFT' }])
      .select();
    
    if (error) throw error;

    await activityService.logActivity({
      title: 'حفظ مسودة تنبيه',
      description: `تم حفظ مسودة: ${notification.title}`,
      type: 'NOTIFICATION',
      icon: 'drafts',
      icon_color: 'bg-slate-400'
    });

    return data[0] as Notification;
  },

  async getNotifications(employeeId?: string) {
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (employeeId) {
      // Get notifications for everyone OR specifically for this employee
      query = query.or(`target.eq.ALL,employee_id.eq.${employeeId}`);
    }

    const { data, error } = await query;
    
    if (error) throw error;
    return data as Notification[];
  },

  async markAsRead(id: string) {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    
    if (error) throw error;
  },

  async getUnreadCount(employeeId?: string) {
    let query = supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'SENT')
      .eq('is_read', false);
    
    if (employeeId) {
      query = query.or(`target.eq.ALL,employee_id.eq.${employeeId}`);
    }

    const { count, error } = await query;
    
    if (error) throw error;
    return count || 0;
  },

  subscribeToNotifications(onEvent: (payload: any) => void) {
    return supabase
      .channel('notifications_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications'
        },
        (payload) => {
          onEvent(payload);
        }
      )
      .subscribe();
  }
};
