export type UserRole = 'ADMIN' | 'MEMBER';
export type EmployeeStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'FROZEN' | 'DISMISSED';

export type ScreenType = 
  | 'SPLASH' 
  | 'LOGIN_MEMBER' 
  | 'REGISTER_MEMBER'
  | 'LOGIN_ADMIN' 
  | 'DASHBOARD' 
  | 'EMPLOYEE_MANAGEMENT' 
  | 'WEEKLY_REST' 
  | 'MY_WEEKLY_REST'
  | 'WEAPON_CHECK' 
  | 'FUEL_TRACKING' 
  | 'REGISTRATION_REQUESTS' 
  | 'ACTIVITY_LOG' 
  | 'NEW_NOTIFICATION' 
  | 'VIEW_NOTIFICATIONS'
  | 'SETTINGS'
  | 'WAITING_APPROVAL'
  | 'PENDING'
  | 'REJECTED'
  | 'FROZEN'
  | 'DISMISSED'
  | 'NO_PROFILE'
  | 'CONNECTION_ERROR'
  | 'FIX_RLS';

export interface NavigationProps {
  onNavigate: (screen: ScreenType) => void;
  userRole?: UserRole;
  userId?: string;
  employeeId?: string;
}

export interface VehicleType {
  id: string;
  name: string;
  created_at: string;
}

export interface FuelEntry {
  id: string;
  employee_id: string;
  vehicle_type_id: string;
  fuel_type: 'بنزين 91' | 'بنزين 95' | 'ديزل';
  quantity: number;
  distance: number;
  odometer: number;
  image_url: string;
  created_at: string;
  vehicle_name?: string;
}
