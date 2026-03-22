import React, { useState, useEffect, useRef } from 'react';
import { ScreenType, UserRole } from './types';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { User } from '@supabase/supabase-js';
import { motion, AnimatePresence } from 'motion/react';
import SupabaseConfigSplash from './components/SupabaseConfigSplash';
import NotificationToast from './components/NotificationToast';
import LoginMember from './components/LoginMember';
import RegisterMember from './components/RegisterMember';
import LoginAdmin from './components/LoginAdmin';
import Dashboard from './components/Dashboard';
import EmployeeManagement from './components/EmployeeManagement';
import WeeklyRest from './components/WeeklyRest';
import MyWeeklyRest from './components/MyWeeklyRest';
import WeaponCheck from './components/WeaponCheck';
import FuelTracking from './components/FuelTracking';
import RegistrationRequests from './components/RegistrationRequests';
import ActivityLog from './components/ActivityLog';
import NewNotification from './components/NewNotification';
import ViewNotifications from './components/ViewNotifications';
import Settings from './components/Settings';
import StatusScreen from './components/StatusScreen';
import AccessDenied from './components/AccessDenied';
import FixRLS from './components/FixRLS';
import BottomNav from './components/BottomNav';

const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('LOGIN_MEMBER');
  const [userRole, setUserRole] = useState<UserRole | undefined>(undefined);
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  const currentScreenRef = useRef<ScreenType>(currentScreen);
  const isBootstrapping = useRef(true);

  const [isSlowConnection, setIsSlowConnection] = useState(false);
  const [cachedEmployee, setCachedEmployee] = useState<{ name: string; role: string } | null>(null);

  useEffect(() => {
    let isMounted = true;

    // Load cached employee info for instant greeting
    const cached = localStorage.getItem('cached_employee_info');
    if (cached) {
      try {
        setCachedEmployee(JSON.parse(cached));
      } catch (e) {
        console.error('Error parsing cached employee info');
      }
    }

    const withTimeout = <T,>(promise: Promise<T>, ms: number, errorMessage: string): Promise<T> => {
      return new Promise((resolve, reject) => {
        const timeoutId = setTimeout(() => reject(new Error(errorMessage)), ms);
        promise.then(
          (res) => { clearTimeout(timeoutId); resolve(res); },
          (err) => { clearTimeout(timeoutId); reject(err); }
        );
      });
    };

    const fetchEmployeeProfile = async (activeUser: User) => {
      if (!activeUser?.id) {
        console.error('[BOOTSTRAP] No active user ID found.');
        setCurrentScreen('LOGIN_MEMBER');
        setAuthChecked(true);
        setLoading(false);
        return;
      }

      let retries = 2;
      let delay = 1000;
      let profileData = null;
      let fetchError = null;

      const slowConnectionTimer = setTimeout(() => {
        if (isMounted) setIsSlowConnection(true);
      }, 3000);

      while (retries >= 0) {
        try {
          console.log(`[BOOTSTRAP] 4. Fetching profile from DB (Attempts left: ${retries})...`);
          
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 15000);

          const { data, error } = await supabase
            .from('employees')
            .select('*')
            .eq('user_id', activeUser.id)
            .abortSignal(controller.signal)
            .maybeSingle();

          clearTimeout(timeoutId);

          if (error) throw error;
          
          profileData = data;
          fetchError = null;
          break; // Success
        } catch (err: any) {
          fetchError = err;
          console.warn(`[BOOTSTRAP] Fetch attempt failed: ${err.message || 'Unknown error'}`);
          
          // Don't retry if it's a clear syntax/auth error from Postgres (e.g., 42P01 undefined_table)
          if (err.code && err.code.startsWith('42')) {
             break;
          }
          const errorMsg = err.message || String(err);
          if (errorMsg.includes('infinite recursion')) {
             break;
          }

          retries--;
          if (retries >= 0) {
            await new Promise(res => setTimeout(res, delay));
            delay *= 2;
          }
        }
      }

      clearTimeout(slowConnectionTimer);

      if (!isMounted) return;

      const userEmail = activeUser.email?.toLowerCase()?.trim();
      const adminEmails = ['mohcenneddam@gmail.com', 'zikara@gmail.com'];
      const isAdminEmail = !!(userEmail && adminEmails.includes(userEmail));

      if (fetchError) {
        const errorMsg = (fetchError.message || String(fetchError)).toLowerCase();
        console.error('[BOOTSTRAP] 5. Exhausted retries fetching profile. Error:', errorMsg);
        
        if (errorMsg.includes('infinite recursion') || errorMsg.includes('recursion') || errorMsg.includes('policy')) {
          console.log('[BOOTSTRAP] 6. Navigating to FIX_RLS (Recursion detected)');
          setCurrentScreen('FIX_RLS');
          setAuthChecked(true);
          setLoading(false);
          return;
        } else if (isAdminEmail) {
          console.log('[BOOTSTRAP] 6. Admin Emergency Bypass Triggered');
          setUserRole('ADMIN');
          setCurrentScreen('DASHBOARD');
        } else {
          console.log('[BOOTSTRAP] 6. Navigating to CONNECTION_ERROR');
          setCurrentScreen('CONNECTION_ERROR');
        }
      } else if (!profileData) {
        console.log('[BOOTSTRAP] 5. No profile found in DB.');
        if (isAdminEmail) {
          console.log('[BOOTSTRAP] 6. Admin detected without profile: Auto-provisioning session role');
          setUserRole('ADMIN');
          setCurrentScreen('DASHBOARD');
        } else {
          console.log('[BOOTSTRAP] 6. Navigating to NO_PROFILE');
          setCurrentScreen('NO_PROFILE');
        }
      } else {
        console.log('[BOOTSTRAP] 5. Profile found. Status:', profileData.status, 'Role:', profileData.role);
        setEmployee(profileData);
        setUserRole(profileData.role as UserRole);
        
        localStorage.setItem('cached_employee_info', JSON.stringify({
          name: profileData.full_name,
          role: profileData.role
        }));

        // 3. Navigation Decision
        switch (profileData.status) {
          case 'APPROVED':
            console.log('[BOOTSTRAP] 6. Status APPROVED -> DASHBOARD');
            setCurrentScreen('DASHBOARD');
            break;
          case 'PENDING':
            console.log('[BOOTSTRAP] 6. Status PENDING -> WAITING_APPROVAL');
            setCurrentScreen('WAITING_APPROVAL');
            break;
          case 'REJECTED':
            console.log('[BOOTSTRAP] 6. Status REJECTED -> REJECTED screen');
            setCurrentScreen('REJECTED');
            break;
          case 'FROZEN':
            console.log('[BOOTSTRAP] 6. Status FROZEN -> FROZEN screen');
            setCurrentScreen('FROZEN');
            break;
          case 'DISMISSED':
            console.log('[BOOTSTRAP] 6. Status DISMISSED -> DISMISSED screen');
            setCurrentScreen('DISMISSED');
            break;
          default:
            console.log(`[BOOTSTRAP] 6. Unknown status ${profileData.status} -> LOGIN`);
            setCurrentScreen('LOGIN_MEMBER');
        }
      }

      setAuthChecked(true);
      setLoading(false);
      console.log('[BOOTSTRAP] 7. Bootstrap complete. Loading=false');
    };

    const bootstrap = async () => {
      if (!isBootstrapping.current) return;
      console.log('[BOOTSTRAP] 1. Starting bootstrap process...');
      // No longer setting loading to true to avoid splash screen
      
      try {
        console.log('[BOOTSTRAP] 2. Checking Supabase session...');
        const response = await withTimeout(
          supabase.auth.getSession(),
          10000,
          'Session check timeout'
        );
        const { data: { session }, error } = response as any;

        if (error) throw error;

        if (!session?.user) {
          console.log('[BOOTSTRAP] 3. No session found. Navigating to LOGIN.');
          if (isMounted) {
            setUser(null);
            setCurrentScreen('LOGIN_MEMBER');
            setAuthChecked(true);
            setLoading(false);
            isBootstrapping.current = false;
          }
          return;
        }

        console.log('[BOOTSTRAP] 3. Session found for user:', session.user.email);
        if (isMounted) setUser(session.user);
        await fetchEmployeeProfile(session.user);

      } catch (error: any) {
        console.error('[BOOTSTRAP] Bootstrap failed:', error.message);
        if (isMounted) {
          setCurrentScreen('CONNECTION_ERROR');
          setAuthChecked(true);
          setLoading(false);
        }
      } finally {
        if (isMounted) {
          isBootstrapping.current = false;
        }
      }
    };

    bootstrap();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[AUTH EVENT]', event);
      if (event === 'SIGNED_IN' && session?.user) {
        if (!isBootstrapping.current && isMounted) {
           console.log('[AUTH EVENT] User signed in, fetching profile...');
           setUser(session.user);
           setLoading(true);
           await fetchEmployeeProfile(session.user);
        }
      } else if (event === 'SIGNED_OUT') {
        console.log('[AUTH EVENT] User signed out.');
        if (isMounted) {
          setUser(null);
          setEmployee(null);
          setUserRole(undefined);
          setCurrentScreen('LOGIN_MEMBER');
          localStorage.removeItem('cached_employee_info');
          setLoading(false);
          setAuthChecked(true);
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (!isSupabaseConfigured) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-bg-light shadow-2xl relative overflow-hidden">
        <SupabaseConfigSplash />
      </div>
    );
  }

  const handleNavigate = (screen: ScreenType) => {
    setCurrentScreen(screen);
  };

  const RoleGuard: React.FC<{ children: React.ReactNode; allowedRoles: UserRole[] }> = ({ children, allowedRoles }) => {
    if (!userRole || !allowedRoles.includes(userRole)) {
      return <AccessDenied onNavigate={handleNavigate} userRole={userRole} />;
    }
    return <>{children}</>;
  };

  const renderScreen = () => {
    const handleForceBypass = () => {
      console.log('Admin triggered manual bypass');
      setUserRole('ADMIN');
      setLoading(false);
      setAuthChecked(true);
      setCurrentScreen('DASHBOARD');
    };

    const commonProps = { 
      onNavigate: handleNavigate, 
      userRole, 
      userId: user?.id,
      employeeId: employee?.id,
      cachedEmployee,
      onForceBypass: handleForceBypass
    };

    if (loading && !authChecked) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-bg-light">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      );
    }

    // Auth Guard
    if (!user) {
      if (currentScreen === 'REGISTER_MEMBER') return <RegisterMember {...commonProps} />;
      if (currentScreen === 'LOGIN_ADMIN') return <LoginAdmin {...commonProps} />;
      return <LoginMember {...commonProps} />;
    }

    // Status Guard for logged in users
    // We skip this if we are on the registration screen to allow the success message to be shown
    if (user && employee && currentScreen !== 'REGISTER_MEMBER') {
      if (employee.status === 'PENDING') {
        return <StatusScreen type="PENDING" onNavigate={handleNavigate} />;
      }
      if (employee.status === 'REJECTED') {
        return <StatusScreen type="REJECTED" onNavigate={handleNavigate} />;
      }
      if (employee.status === 'DISMISSED' || employee.status === 'FROZEN') {
        return <StatusScreen type={employee.status} onNavigate={handleNavigate} />;
      }
    }

    switch (currentScreen) {
      case 'LOGIN_MEMBER':
        if (user && employee?.status === 'APPROVED') return <Dashboard {...commonProps} />;
        return <LoginMember {...commonProps} />;
      case 'LOGIN_ADMIN':
        if (user && employee?.status === 'APPROVED') return <Dashboard {...commonProps} />;
        return <LoginAdmin {...commonProps} />;
      case 'REGISTER_MEMBER':
        if (user && employee) return <Dashboard {...commonProps} />;
        return <RegisterMember {...commonProps} />;
      case 'DASHBOARD':
        return <Dashboard {...commonProps} />;
      case 'EMPLOYEE_MANAGEMENT':
        return (
          <RoleGuard allowedRoles={['ADMIN']}>
            <EmployeeManagement {...commonProps} />
          </RoleGuard>
        );
      case 'WEEKLY_REST':
        return (
          <RoleGuard allowedRoles={['ADMIN']}>
            <WeeklyRest {...commonProps} />
          </RoleGuard>
        );
      case 'MY_WEEKLY_REST':
        return <MyWeeklyRest {...commonProps} />;
      case 'WEAPON_CHECK':
        return <WeaponCheck {...commonProps} />;
      case 'FUEL_TRACKING':
        return <FuelTracking {...commonProps} />;
      case 'REGISTRATION_REQUESTS':
        return (
          <RoleGuard allowedRoles={['ADMIN']}>
            <RegistrationRequests {...commonProps} />
          </RoleGuard>
        );
      case 'ACTIVITY_LOG':
        return <ActivityLog {...commonProps} />;
      case 'NEW_NOTIFICATION':
        return (
          <RoleGuard allowedRoles={['ADMIN']}>
            <NewNotification {...commonProps} />
          </RoleGuard>
        );
      case 'VIEW_NOTIFICATIONS':
        return <ViewNotifications {...commonProps} />;
      case 'SETTINGS':
        return <Settings {...commonProps} />;
      case 'WAITING_APPROVAL':
      case 'PENDING':
        return <StatusScreen type="PENDING" onNavigate={handleNavigate} />;
      case 'REJECTED':
        return <StatusScreen type="REJECTED" onNavigate={handleNavigate} />;
      case 'FROZEN':
        return <StatusScreen type="FROZEN" onNavigate={handleNavigate} />;
      case 'DISMISSED':
        return <StatusScreen type="DISMISSED" onNavigate={handleNavigate} />;
      case 'NO_PROFILE':
        return <StatusScreen type="NO_PROFILE" onNavigate={handleNavigate} />;
      case 'CONNECTION_ERROR':
        return <StatusScreen type="CONNECTION_ERROR" onNavigate={handleNavigate} />;
      case 'FIX_RLS':
        return <FixRLS />;
      default:
        return <Dashboard {...commonProps} />;
    }
  };

  if (currentScreen === 'FIX_RLS') {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-white shadow-2xl relative overflow-hidden flex flex-col">
        <FixRLS />
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-white shadow-2xl relative overflow-hidden flex flex-col pb-20">
      <NotificationToast />
      <AnimatePresence mode="wait">
        <motion.div
          key={currentScreen}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="flex-1 flex flex-col"
        >
          {renderScreen()}
        </motion.div>
      </AnimatePresence>
      <BottomNav 
        currentScreen={currentScreen} 
        onNavigate={handleNavigate} 
        userRole={userRole} 
      />
    </div>
  );
};

export default App;
