import { supabase } from '../lib/supabase';

export interface Activity {
  id: string;
  title: string;
  description: string;
  type: 'EMPLOYEE' | 'FUEL' | 'WEAPON' | 'NOTIFICATION' | 'SYSTEM' | 'REST';
  icon: string;
  icon_color: string;
  created_at: string;
}

export const activityService = {
  async getActivities() {
    const { data, error } = await supabase
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as Activity[];
  },

  async logActivity(activity: Omit<Activity, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('activity_logs')
      .insert([activity])
      .select();
    
    if (error) throw error;
    return data[0] as Activity;
  }
};
