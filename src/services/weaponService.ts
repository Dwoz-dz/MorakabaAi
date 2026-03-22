import { supabase } from '../lib/supabase';
import { activityService } from './activityService';

export interface WeaponCheck {
  id: string;
  employee_id?: string;
  weapon_id: string;
  weapon_type: string;
  status: string;
  image_url?: string;
  signature_url?: string;
  check_status: 'PENDING' | 'APPROVED' | 'REJECTED';
  admin_note?: string;
  inspector_name: string;
  created_at?: string;
}

export const weaponService = {
  async uploadFile(file: File, bucket: string) {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError, data } = await supabase.storage
      .from(bucket)
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return publicUrl;
  },

  async addWeaponCheck(check: Omit<WeaponCheck, 'id' | 'created_at'>) {
    const { error } = await supabase
      .from('weapon_checks')
      .insert([check]);
    
    if (error) throw error;

    await activityService.logActivity({
      title: 'فحص سلاح جديد',
      description: `تم إرسال فحص لقطعة ${check.weapon_id} (${check.weapon_type}) للمراجعة`,
      type: 'WEAPON',
      icon: 'military_tech',
      icon_color: 'bg-slate-700'
    });
  },

  async getWeaponChecks() {
    const { data, error } = await supabase
      .from('weapon_checks')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as WeaponCheck[];
  },

  async updateWeaponCheckStatus(id: string, status: 'APPROVED' | 'REJECTED', note?: string) {
    // 1. Get the weapon check record to find the employee_id
    const { data: checkData, error: fetchError } = await supabase
      .from('weapon_checks')
      .select('employee_id, weapon_id')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    // 2. Update the status
    const { error } = await supabase
      .from('weapon_checks')
      .update({ check_status: status, admin_note: note })
      .eq('id', id);
    
    if (error) throw error;

    // 3. Log activity
    await activityService.logActivity({
      title: status === 'APPROVED' ? 'قبول فحص سلاح' : 'رفض فحص سلاح',
      description: `تم ${status === 'APPROVED' ? 'قبول' : 'رفض'} فحص السلاح رقم ${checkData.weapon_id}${note ? ` • ملاحظة: ${note}` : ''}`,
      type: 'WEAPON',
      icon: status === 'APPROVED' ? 'check_circle' : 'cancel',
      icon_color: status === 'APPROVED' ? 'bg-emerald-500' : 'bg-red-500'
    });

    // 4. Send notification to employee
    if (checkData.employee_id) {
      const title = status === 'APPROVED' ? 'قبول فحص السلاح' : 'رفض فحص السلاح';
      const message = status === 'APPROVED' 
        ? `تم قبول فحص السلاح رقم ${checkData.weapon_id} بنجاح.`
        : `تم رفض فحص السلاح رقم ${checkData.weapon_id}. السبب: ${note || 'غير محدد'}`;

      await supabase.from('notifications').insert([{
        employee_id: checkData.employee_id,
        title: title,
        message: message,
        target: 'EMPLOYEE',
        status: 'SENT'
      }]);
    }
  },

  async deleteWeaponCheck(id: string) {
    // Get info before deletion for logging
    const { data: checkData } = await supabase
      .from('weapon_checks')
      .select('weapon_id')
      .eq('id', id)
      .single();

    const { error } = await supabase
      .from('weapon_checks')
      .delete()
      .eq('id', id);
    
    if (error) throw error;

    await activityService.logActivity({
      title: 'حذف سجل فحص سلاح',
      description: `تم حذف سجل السلاح رقم ${checkData?.weapon_id || id} نهائياً من النظام`,
      type: 'WEAPON',
      icon: 'delete_forever',
      icon_color: 'bg-red-600'
    });
  }
};
