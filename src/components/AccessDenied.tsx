import React from 'react';
import { motion } from 'motion/react';
import { NavigationProps } from '../types';

const AccessDenied: React.FC<NavigationProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-bg-light p-6 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] size-[500px] bg-primary/5 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-20%] right-[-10%] size-[400px] bg-accent/5 rounded-full blur-[100px]"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md z-10"
      >
        <div className="bg-white rounded-[2.5rem] shadow-premium border border-slate-100 p-8 text-center">
          <div className="size-24 bg-red-50 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-sm">
            <span className="material-symbols-outlined text-red-500 text-5xl font-fill">lock_person</span>
          </div>
          
          <h2 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">وصول غير مصرح</h2>
          <p className="text-slate-500 text-sm font-medium leading-relaxed mb-10 px-4">
            عذراً، لا تملك الصلاحيات الكافية للوصول إلى هذه الصفحة. هذه المنطقة مخصصة للمسؤولين فقط.
          </p>

          <button
            onClick={() => onNavigate('DASHBOARD')}
            className="w-full bg-primary text-white font-black py-4 rounded-2xl shadow-lg shadow-primary/20 transition-all active:scale-95 flex items-center justify-center gap-3"
          >
            <span className="material-symbols-outlined text-xl">dashboard</span>
            <span>العودة للرئيسية</span>
          </button>
        </div>
        
        <p className="text-center mt-12 text-slate-300 text-[10px] font-black uppercase tracking-[0.4em]">Security Protocol 403</p>
      </motion.div>
    </div>
  );
};

export default AccessDenied;
