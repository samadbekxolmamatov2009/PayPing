import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, Moon, Sun } from 'lucide-react';
import Sidebar from './Sidebar';

function useDarkMode() {
  const [dark, setDark] = useState(() => localStorage.getItem('payping-theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('payping-theme', dark ? 'dark' : 'light');
  }, [dark]);

  return [dark, setDark];
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useDarkMode();

  return (
    <div className="flex h-screen bg-surface-soft dark:bg-surface-dark">
      <aside className="hidden w-64 shrink-0 border-r border-gray-200 bg-white dark:border-gray-800 dark:bg-surface-dark-soft lg:block">
        <Sidebar />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 bg-white dark:bg-surface-dark-soft">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-surface-dark-soft lg:hidden">
          <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800">
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-base font-semibold text-accent">PayPing</span>
          <button onClick={() => setDark((d) => !d)} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800">
            {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </header>

        <div className="hidden justify-end px-6 pt-4 lg:flex">
          <button
            onClick={() => setDark((d) => !d)}
            className="rounded-lg p-2 text-ink-muted hover:bg-gray-100 dark:hover:bg-gray-800"
            title="Mavzuni almashtirish"
          >
            {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>

        <main className="flex-1 px-4 py-4 lg:px-8 lg:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
