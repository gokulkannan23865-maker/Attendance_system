import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Fingerprint,
  Banknote
} from 'lucide-react';

const mobileTabs = [
  { name: 'Home', to: '/', icon: LayoutDashboard },
  { name: 'Staff', to: '/employees', icon: Users },
  { name: 'Attend', to: '/attendance', icon: CalendarCheck },
  { name: 'Enroll', to: '/enrollment', icon: Fingerprint },
  { name: 'Payroll', to: '/payroll', icon: Banknote },
];

export default function MobileBottomNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl border-t border-stone-200 dark:border-stone-800 px-2 py-1.5 shadow-2xl">
      <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
        {mobileTabs.map((item) => (
          <NavLink
            key={item.name}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all ${
                isActive
                  ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 font-bold'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
              }`
            }
          >
            <item.icon className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] leading-none">{item.name}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
