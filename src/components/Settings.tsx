import React from 'react';
import { NavigationProps } from '../types';
import { motion } from 'motion/react';
import { supabase } from '../lib/supabase';

const Settings: React.FC<NavigationProps> = ({ onNavigate }) => {
  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      onNavigate('LOGIN_MEMBER');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <div className="bg-bg-light font-arabic text-slate-900 min-h-screen flex flex-col relative overflow-x-hidden pb-32">
      {/* Premium Background Gradients */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -mr-64 -mt-64 z-0"></div>
      <div className="fixed bottom-0 left-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] -ml-64 -mb-64 z-0"></div>

      <header className="p-6 bg-white/70 backdrop-blur-xl sticky top-0 z-40 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-slate-900">الإعدادات</h1>
            <p className="text-[10px] font-bold text-primary uppercase tracking-widest">SYSTEM SETTINGS</p>
          </div>
          <button onClick={() => onNavigate('DASHBOARD')} className="size-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-primary/5 hover:text-primary transition-all">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
      </header>

      <main className="p-6 space-y-8 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-5 p-6 bg-white rounded-[2.5rem] border border-slate-100 shadow-premium"
        >
          <div className="size-20 rounded-3xl bg-primary flex items-center justify-center text-white shadow-lg relative overflow-hidden shrink-0">
            <div className="absolute top-[-10px] left-[-10px] size-24 bg-white/10 rounded-full blur-xl"></div>
            <span className="material-symbols-outlined text-5xl relative z-10">person</span>
          </div>
          <div className="flex-1 overflow-hidden">
            <h2 className="text-xl font-black text-slate-900 truncate">المسؤول العام</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">mohcenneddam@gmail.com</p>
            <button className="text-primary text-[10px] font-black uppercase tracking-widest mt-2 flex items-center gap-1">
              تعديل الملف الشخصي
              <span className="material-symbols-outlined text-xs">edit</span>
            </button>
          </div>
        </motion.div>

        <section className="space-y-4">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pr-2">النظام</h3>
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-premium overflow-hidden">
            <SettingItem icon="notifications" label="الإشعارات والتنبيهات" toggle checked />
            <SettingItem icon="language" label="لغة التطبيق" value="العربية" />
            <SettingItem icon="palette" label="المظهر" value="الوضع النهاري" />
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pr-2">الأمان</h3>
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-premium overflow-hidden">
            <SettingItem icon="lock" label="تغيير كلمة المرور" />
            <SettingItem icon="fingerprint" label="تسجيل الدخول بالبصمة" toggle />
            <SettingItem icon="devices" label="الأجهزة المرتبطة" value="2 جهاز" />
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pr-2">حول</h3>
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-premium overflow-hidden">
            <SettingItem icon="info" label="عن تطبيق MORAKABA" />
            <SettingItem icon="description" label="الشروط والأحكام" />
            <SettingItem icon="support_agent" label="تواصل مع الدعم الفني" />
          </div>
        </section>

        <div className="space-y-4 pt-4">
          <button onClick={handleLogout} className="w-full h-16 bg-red-50 text-red-600 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 border border-red-100 hover:bg-red-100 transition-all">
            <span className="material-symbols-outlined text-sm">logout</span> تسجيل الخروج
          </button>
          <p className="text-center text-[9px] font-black text-slate-300 uppercase tracking-widest">إصدار التطبيق 2026.1.0 (Build 992)</p>
        </div>
      </main>
    </div>
  );
};

const SettingItem: React.FC<{ icon: string; label: string; toggle?: boolean; checked?: boolean; value?: string }> = ({ icon, label, toggle, checked, value }) => (
  <div className="flex items-center justify-between p-6 border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors cursor-pointer group">
    <div className="flex items-center gap-4">
      <div className="size-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-all">
        <span className="material-symbols-outlined text-2xl">{icon}</span>
      </div>
      <span className="text-sm font-black text-slate-900">{label}</span>
    </div>
    {toggle ? (
      <label className="relative inline-flex items-center cursor-pointer">
        <input defaultChecked={checked} className="sr-only peer" type="checkbox" />
        <div className="w-12 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:-translate-x-full rtl:peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
      </label>
    ) : (
      <div className="flex items-center gap-2">
        {value && <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{value}</span>}
        <span className="material-symbols-outlined text-slate-300 group-hover:text-primary transition-all">chevron_left</span>
      </div>
    )}
  </div>
);

export default Settings;
