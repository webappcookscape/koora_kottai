import { useState } from 'react';
import { NavLink, Outlet, Navigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  CalendarCheck,
  Clock,
  Tag,
  Users,
  CreditCard,
  Image,
  Sparkles,
  Settings,
  BarChart3,
  LogOut,
  Menu,
  X,
  Leaf,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Bookings', to: '/admin/bookings', icon: CalendarCheck },
  { label: 'Availability', to: '/admin/availability', icon: CalendarDays },
  { label: 'Time Slots', to: '/admin/slots', icon: Clock },
  { label: 'Pricing Rules', to: '/admin/pricing', icon: Tag },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Gallery', to: '/admin/gallery', icon: Image },
  { label: 'Facilities', to: '/admin/facilities', icon: Sparkles },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
  { label: 'Reports & Logs', to: '/admin/reports', icon: BarChart3 },
];

export default function AdminLayout() {
  const { isAuthenticated, checking, admin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream text-forest font-medium text-sm">
        Verifying admin session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[#F4F2EC] flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-forest-dark text-cream flex flex-col transition-transform ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-cream/10">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gold/20 border border-gold/40 flex items-center justify-center text-gold-light">
              <Leaf className="w-4 h-4" />
            </div>
            <div>
              <span className="font-serif text-xl font-bold leading-none block">Koorakottai</span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-gold-light">Admin Panel</span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-cream/70 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-gold text-forest-dark font-semibold shadow-sm'
                      : 'text-cream/80 hover:bg-cream/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-cream/10 space-y-2">
          <Link
            to="/"
            target="_blank"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs text-cream/75 hover:bg-cream/10"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View Live Website
          </Link>
          <div className="px-3.5 py-2 text-xs text-cream/60">
            <p className="font-semibold text-cream truncate">{admin?.name}</p>
            <p className="truncate">{admin?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-beige px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-forest hover:bg-cream"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
              DEMO PAYMENT MODE
            </span>
          </div>
          <span className="text-xs text-ink/60 hidden sm:inline">
            Timezone: Asia/Kolkata (IST)
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
