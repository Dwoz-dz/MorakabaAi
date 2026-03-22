import { supabase } from '../lib/supabase';
import { activityService } from './activityService';

export interface Employee {
  id: string;
  user_id?: string;
  name: string;
  email?: string;
  group_name: string;
  rank: string;
  role: 'ADMIN' | 'MEMBER';
  status: 'PENDING' | 'APPROVED' | 'FROZEN' | 'DISMISSED' | 'REJECTED';
  avatar?: string;
  created_at?: string;
}

export interface EmployeeLog {
  id: string;
  employee_id: string;
  action: string;
  details: string;
  created_at: string;
}

export const employeeService = {
  async getEmployees() {
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as Employee[];
  },

  async updateEmployeeStatus(id: string, status: Employee['status']) {
    const { error } = await supabase
      .from('employees')
      .update({ status })
      .eq('id', id);
    
    if (error) throw error;

    const action = status === 'APPROVED' ? 'تفعيل الحساب' : status === 'FROZEN' ? 'تجميد الحساب' : 'فصل نهائي';
    await this.logEmployeeActivity(id, action, `تم تغيير حالة الموظف إلى ${action}`);

    // Send notification to employee
    await supabase.from('notifications').insert([{
      employee_id: id,
      title: 'تحديث حالة الحساب',
      message: `قام المسؤول بتغيير حالة حسابك إلى: ${action}`,
      target: 'EMPLOYEE',
      status: 'SENT'
    }]);

    await activityService.logActivity({
      title: 'تحديث حالة موظف',
      description: `تم تغيير حالة الموظف إلى ${action}`,
      type: 'EMPLOYEE',
      icon: status === 'APPROVED' ? 'check_circle' : status === 'FROZEN' ? 'block' : 'delete_forever',
      icon_color: status === 'APPROVED' ? 'bg-emerald-500' : status === 'FROZEN' ? 'bg-amber-500' : 'bg-red-500'
    });
  },

  async promoteEmployee(id: string, newRank: string) {
    const { error } = await supabase
      .from('employees')
      .update({ rank: newRank })
      .eq('id', id);
    
    if (error) throw error;

    await this.logEmployeeActivity(id, 'ترقية الموظف', `تمت ترقية الموظف إلى رتبة ${newRank}`);

    // Send notification to employee
    await supabase.from('notifications').insert([{
      employee_id: id,
      title: 'ترقية جديدة',
      message: `مبروك! تمت ترقيتك إلى رتبة: ${newRank}`,
      target: 'EMPLOYEE',
      status: 'SENT'
    }]);

    await activityService.logActivity({
      title: 'ترقية موظف',
      description: `تمت ترقية الموظف إلى رتبة ${newRank}`,
      type: 'EMPLOYEE',
      icon: 'trending_up',
      icon_color: 'bg-primary'
    });
  },

  async addEmployee(employee: Omit<Employee, 'id' | 'status'>) {
    const { data, error } = await supabase
      .from('employees')
      .insert([{ ...employee, status: 'APPROVED' }])
      .select()
      .single();
    
    if (error) throw error;

    await this.logEmployeeActivity(data.id, 'إضافة موظف', `تمت إضافة الموظف الجديد: ${employee.name}`);

    await activityService.logActivity({
      title: 'إضافة موظف',
      description: `تمت إضافة الموظف الجديد: ${employee.name}`,
      type: 'EMPLOYEE',
      icon: 'person_add',
      icon_color: 'bg-primary'
    });

    return data;
  },

  async deleteEmployee(id: string) {
    const { error } = await supabase
      .from('employees')
      .delete()
      .eq('id', id);
    
    if (error) throw error;

    await activityService.logActivity({
      title: 'حذف موظف',
      description: `تم حذف الموظف نهائياً من النظام`,
      type: 'EMPLOYEE',
      icon: 'delete_forever',
      icon_color: 'bg-red-500'
    });
  },

  async logEmployeeActivity(employeeId: string, action: string, details: string) {
    const { error } = await supabase
      .from('employee_activity_logs')
      .insert([{ employee_id: employeeId, action, details }]);
    
    if (error) console.error('Error logging employee activity:', error);
  },

  async getEmployeeHistory(employeeId: string) {
    const { data, error } = await supabase
      .from('employee_activity_logs')
      .select('*')
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as EmployeeLog[];
  }
};
