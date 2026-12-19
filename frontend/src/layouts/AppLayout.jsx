import { NavLink, Outlet } from 'react-router-dom';
import { Activity, Bell, LayoutDashboard, Settings, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/useAuth';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/monitors', label: 'Monitors', icon: Activity },
  { to: '/incidents', label: 'Incidents', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings }
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-[#f4f7fb] flex">
      <aside className="fixed inset-y-0 left-0 z-20 w-64 bg-[#101827] text-slate-300 flex-col hidden md:flex">
        <div className="h-20 flex items-center px-6 border-b border-slate-800">
          <ShieldCheck className="text-blue-500 mr-3" size={28} />
          <span className="text-xl font-bold text-white">APIWatch</span>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition ${isActive ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 hover:text-white'}`
            }>
              <Icon size={19} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-800">
          <button onClick={logout} className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm hover:bg-slate-800 hover:text-white">
            <LogOut size={19} /> Logout
          </button>
        </div>
      </aside>
      <main className="flex-1 md:ml-64 min-w-0">
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-5 md:px-8">
          <div className="md:hidden font-bold text-slate-900">APIWatch</div>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={logout} className="md:hidden text-sm font-medium text-slate-500">Log out</button>
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-slate-800">{user?.name}</div>
              <div className="text-xs text-slate-500">{user?.email}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 grid place-items-center font-bold">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
          </div>
        </header>
        <div className="p-5 pb-24 md:p-8"><Outlet /></div>
      </main>
      <nav className="md:hidden fixed inset-x-0 bottom-0 z-30 bg-white border-t border-slate-200 px-2 py-2 flex justify-around">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-medium ${isActive ? 'text-blue-600' : 'text-slate-500'}`
          }>
            <Icon size={19} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
