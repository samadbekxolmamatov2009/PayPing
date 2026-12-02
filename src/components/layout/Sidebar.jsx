import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileText,
  Wallet,
  AlertCircle,
  Bell,
  BarChart3,
  Settings,
  Plus,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useOrg } from '../../context/OrgContext';

const NAV_ITEMS = [
  { to: '/', label: 'Boshqaruv paneli', icon: LayoutDashboard, end: true },
  { to: '/clients', label: 'Mijozlar', icon: Users },
  { to: '/invoices', label: 'Hisob-fakturalar', icon: FileText },
  { to: '/payments', label: "To'lovlar", icon: Wallet },
  { to: '/debts', label: 'Qarzdorlik', icon: AlertCircle },
  { to: '/reminders', label: 'Eslatmalar', icon: Bell },
  { to: '/analytics', label: 'Tahlil', icon: BarChart3 },
  { to: '/settings', label: 'Sozlamalar', icon: Settings },
];

export default function Sidebar({ onNavigate }) {
  const { user, signOut } = useAuth();
  const { organization } = useOrg();

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <span className="text-lg font-semibold tracking-tight text-accent">PayPing</span>
      </div>

      <div className="px-4">
        <NavLink
          to="/invoices/new"
          onClick={onNavigate}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent/90"
        >
          <Plus className="h-4 w-4" /> Hisob-faktura yaratish
        </NavLink>
      </div>

      <nav className="mt-6 flex-1 space-y-1 px-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-accent-soft text-accent dark:bg-accent/15'
                  : 'text-ink-muted hover:bg-gray-100 dark:hover:bg-gray-800'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-gray-200 p-4 dark:border-gray-800">
        <p className="truncate text-sm font-medium text-ink dark:text-ink-dark">{organization?.name}</p>
        <p className="truncate text-xs text-ink-muted">{user?.email}</p>
        <button
          onClick={signOut}
          className="mt-3 flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-red-600"
        >
          <LogOut className="h-3.5 w-3.5" /> Chiqish
        </button>
      </div>
    </div>
  );
}
