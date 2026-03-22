import { supabase } from '../lib/supabase';
import { notificationService } from './notificationService';
import { activityService } from './activityService';

export interface WeeklyRestAssignment {
  id: string;
  employee_id: string;
  employee_name: string;
  rest_date: string; // The date of the weekend (Friday/Saturday)
  status: 'PENDING' | 'APPROVED';
  created_at: string;
}

export interface EmployeeRestStats {
  id: string;
  name: string;
  rank: string;
  group: string;
  rest_count: number;
  last_rest_date?: string;
}

export const weeklyRestService = {
  async getEmployeesWithRestStats() {
    // 1. Fetch all employees
    const { data: employees, error: empError } = await supabase
      .from('employees')
      .select('*');
    
    if (empError) throw empError;

    // 2. Fetch all rest assignments to count them and find last date
    const { data: assignments, error: assignError } = await supabase
      .from('weekly_rest_assignments')
      .select('employee_id, rest_date, created_at')
      .order('created_at', { ascending: false });
    
    if (assignError) throw assignError;

    // 3. Map stats
    const stats: EmployeeRestStats[] = employees.map(emp => {
      const empAssignments = assignments.filter(a => a.employee_id === emp.id);
      const count = empAssignments.length;
      const lastRest = empAssignments[0]?.rest_date; // Since ordered by created_at desc

      return {
        id: emp.id,
        name: emp.name,
        rank: emp.rank,
        group: emp.group_name || emp.group, // Handle both field names if they exist
        rest_count: count,
        last_rest_date: lastRest
      };
    });

    return stats.sort((a, b) => a.rest_count - b.rest_count); // Low rest count first (fairness)
  },

  async assignRest(employeeIds: string[], weekDate: string) {
    // 1. Get employee names for notifications
    const { data: employees } = await supabase
      .from('employees')
      .select('id, name')
      .in('id', employeeIds);

    const assignments = employeeIds.map(id => ({
      employee_id: id,
      employee_name: employees?.find(e => e.id === id)?.name || 'موظف',
      rest_date: weekDate,
      status: 'PENDING'
    }));

    // 2. Insert assignments
    const { error } = await supabase
      .from('weekly_rest_assignments')
      .insert(assignments);
    
    if (error) throw error;

    // 3. Send notifications to each employee
    for (const emp of employees || []) {
      await notificationService.sendNotification({
        title: 'تنبيه راحة أسبوعية',
        message: `حضرة الزميل ${emp.name}، لقد تم منحك راحة أسبوعية ليومي الجمعة والسبت القادمين (${weekDate}). استمتع بوقتك!`,
        employee_id: emp.id,
        target: 'ALL'
      });
    }

    return true;
  },

  async getRestHistory() {
    const { data, error } = await supabase
      .from('weekly_rest_assignments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (error) throw error;
    return data as WeeklyRestAssignment[];
  },

  async cancelRest(assignmentId: string, employeeName: string) {
    // 1. Delete the assignment
    const { error } = await supabase
      .from('weekly_rest_assignments')
      .delete()
      .eq('id', assignmentId);
    
    if (error) throw error;

    // 2. Send cancellation notification
    await notificationService.sendNotification({
      title: 'إلغاء الراحة الأسبوعية',
      message: `حضرة الزميل ${employeeName}، نعتذر منك، لقد تم إلغاء راحتك الأسبوعية لضرورة المصلحة. يرجى الالتحاق بالعمل.`,
      target: 'ALL'
    });

    return true;
  },

  async getMyRestAssignment(employeeId: string) {
    const { data, error } = await supabase
      .from('weekly_rest_assignments')
      .select('*')
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data as WeeklyRestAssignment | null;
  },

  async updateRestStatus(assignmentId: string, status: 'APPROVED') {
    const { error } = await supabase
      .from('weekly_rest_assignments')
      .update({ status })
      .eq('id', assignmentId);

    if (error) throw error;

    const { data: assignment } = await supabase
      .from('weekly_rest_assignments')
      .select('employee_name')
      .eq('id', assignmentId)
      .single();

    await activityService.logActivity({
      title: 'تأكيد الراحة',
      description: `تم تأكيد استلام الراحة الأسبوعية من قبل ${assignment?.employee_name || 'موظف'}`,
      type: 'REST',
      icon: 'check_circle',
      icon_color: 'bg-emerald-500'
    });
  }
};
