import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, ClipboardList, Settings, FileText, CalendarClock, FileSearch, LogOut } from 'lucide-react';
import { Logo } from './Logo';

interface SidebarProps {
  onNavigate: () => void;
  isOpen: boolean;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onNavigate, isOpen, onLogout }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Panel Principal', icon: LayoutDashboard, path: '/' },
    { id: 'quotes', label: 'Presupuestos', icon: FileSearch, path: '/quotes' },
    { id: 'orders', label: 'Órdenes de Servicio', icon: ClipboardList, path: '/orders' },
    { id: 'appointments', label: 'Citas y Agendas', icon: CalendarClock, path: '/appointments' },
    { id: 'clients', label: 'Clientes', icon: Users, path: '/clients' },
    { id: 'reports', label: 'Reporte Servicios', icon: FileText, path: '/reports' },
  ];

  return (
    <div className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white transition-transform duration-300 transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:static flex flex-col`}>
      <div className="p-6 border-b border-slate-800">
        <div className="flex flex-col gap-1">
          <div className="bg-white p-2 rounded-lg inline-block w-fit">
            <Logo iconOnly className="h-8" />
          </div>
          <h1 className="text-xl font-bold tracking-tight mt-3">OT-Control</h1>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Gestiona tus Órdenes</p>
        </div>
      </div>

      <nav className="p-4 space-y-2 mt-4 flex-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              onClick={onNavigate}
              className={({ isActive }) => `w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                ? 'bg-slate-100 text-slate-900 shadow-lg'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium text-sm">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) => `w-full flex items-center gap-3 px-4 py-3 transition-colors rounded-xl ${isActive
            ? 'bg-slate-100 text-slate-900 shadow-lg'
            : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
        >
          <Settings className="w-5 h-5" />
          <span className="font-medium text-sm">Configuración</span>
        </NavLink>

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 transition-colors rounded-xl text-red-400 hover:text-white hover:bg-red-500/20"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium text-sm">Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );
};
