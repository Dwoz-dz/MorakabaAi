import React from 'react';
import { ScreenType, UserRole } from '../types';

interface BottomNavProps {
  currentScreen: ScreenType;
  onNavigate: (screen: ScreenType) => void;
  userRole?: UserRole;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentScreen, onNavigate, userRole }) => {
  const isAdmin = userRole === 'ADMIN';

  const navItems = [
    { id: 'DASHBOARD', icon: 'home', label: 'الرئيسية' },
    { id: 'VIEW_NOTIFICATIONS', icon: 'notifications', label: 'التنبيهات' },
    { id: 'SETTINGS', icon: 'settings', label: 'الإعدادات' },
  ];

  if (isAdmin) {
    navItems.splice(1, 0, { id: 'EMPLOYEE_MANAGEMENT', icon: 'group', label: 'الموظفين' });
  }

  const showNav = ['DASHBOARD', 'VIEW_NOTIFICATIONS', 'SETTINGS', 'EMPLOYEE_MANAGEMENT', 'WEEKLY_REST', 'MY_WEEKLY_REST', 'WEAPON_CHECK', 'FUEL_TRACKING', 'REGISTRATION_REQUESTS', 'ACTIVITY_LOG', 'NEW_NOTIFICATION'].includes(currentScreen);

  if (!showNav) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-slate-100 flex justify-around items-center py-3 px-2 z-50 pb-safe shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
      {navItems.map((item) => (
        <button
          key={item.id}
          onClick={() => onNavigate(item.id as ScreenType)}
          className={`flex flex-col items-center gap-1 transition-all active:scale-90 ${
            currentScreen === item.id ? 'text-primary' : 'text-slate-400'
          }`}
        >
          <span className={`material-symbols-outlined text-2xl ${currentScreen === item.id ? 'fill-1' : ''}`}>
            {item.icon}
          </span>
          <span className="text-[10px] font-bold">{item.label}</span>
          {currentScreen === item.id && (
            <div className="w-1 h-1 bg-primary rounded-full mt-0.5" />
          )}
        </button>
      ))}
    </div>
  );
};

export default BottomNav;
