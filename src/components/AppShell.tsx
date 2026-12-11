import { useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  Car,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Route,
  Settings,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { ActivePage, AdminProfile, DashboardData } from '../types';

const ADMIN_AVATAR = '/src/assets/images/admin_tariq_avatar_1796963270883.jpg';

interface AppShellProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  admin: AdminProfile;
  dashboardSummary: DashboardData | null;
  onLogout: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: ActivePage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'live', label: 'Live Car Details', icon: Activity },
  { id: 'vehicles', label: 'Vehicles', icon: Car },
  { id: 'drivers', label: 'Drivers', icon: Users },
  { id: 'trips', label: 'Trips', icon: Route },
  { id: 'challans', label: 'Invoice & Challan', icon: ReceiptText },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES: Record<ActivePage, { section: string; subtitle: string }> = {
  dashboard: { section: 'Dashboard', subtitle: 'Fleet operations overview' },
  live: { section: 'Live Car Details', subtitle: 'Real-time vehicle speed, fuel & route monitor' },
  vehicles: { section: 'Vehicles', subtitle: 'Fleet registry & polymorphic classes' },
  drivers: { section: 'Drivers', subtitle: 'Operator roster & license compliance' },
  trips: { section: 'Trips', subtitle: 'Dispatch scheduling & route history' },
  challans: { section: 'Invoice & Challan', subtitle: 'Distance, load & wheeler freight billing' },
  maintenance: { section: 'Maintenance', subtitle: 'Service logs & preventive schedules' },
  reports: { section: 'Reports', subtitle: 'Executive summaries & CSV exports' },
  settings: { section: 'Settings', subtitle: 'Admin account & security preferences' },
};

export function AppShell({
  activePage,
  onNavigate,
  admin,
  dashboardSummary,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  // Build real actionable notifications from live C++ fleet data
  const alerts: Array<{ id: string; title: string; detail: string; target: ActivePage }> = [];
  if (dashboardSummary) {
    for (const v of dashboardSummary.maintenanceVehicles) {
      alerts.push({
        id: `veh-${v.vehicleId}`,
        title: `${v.vehicleName} under maintenance`,
        detail: `Plate ${v.registrationNumber} · Assigned to ${v.driverName}`,
        target: 'maintenance',
      });
    }
    const now = new Date();
    const soon = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000);
    for (const d of dashboardSummary.drivers) {
      if (d.licenseExpiryDate) {
        const exp = new Date(d.licenseExpiryDate);
        if (!Number.isNaN(exp.getTime()) && exp <= soon) {
          alerts.push({
            id: `drv-${d.driverId}`,
            title: `License renewal due: ${d.fullName}`,
            detail: `License ${d.licenseNumber} expires ${d.licenseExpiryDate}`,
            target: 'drivers',
          });
        }
      }
    }
  }

  const pageMeta = PAGE_TITLES[activePage];

  const handleNavClick = (page: ActivePage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F2F5FA] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B132B] text-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-3 text-left focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-purple-600 to-orange-500 text-white font-display font-bold text-sm shrink-0">
              TM
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold tracking-tight text-white truncate">
                Transport System
              </div>
              <div className="text-[11px] text-slate-400 truncate">Fleet Operations</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <div className="flex items-center gap-3">
            <img
              src={ADMIN_AVATAR}
              alt={admin.fullName}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-lg object-cover bg-slate-700 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-white truncate">{admin.fullName}</div>
              <div className="text-xs text-slate-400 truncate">{admin.role}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(79,70,229,0.14),_transparent_45%),radial-gradient(ellipse_at_top_right,_rgba(234,88,12,0.10),_transparent_40%),radial-gradient(ellipse_at_bottom_left,_rgba(109,40,217,0.09),_transparent_45%),radial-gradient(ellipse_at_bottom_right,_rgba(8,145,178,0.12),_transparent_45%)] bg-[#EEF2FA]">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-20 bg-gradient-to-r from-white via-indigo-50/75 to-cyan-50/70 backdrop-blur-md border-b border-indigo-200/80 shadow-xs px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13px] text-slate-400">
                <span className="font-semibold text-indigo-600">Transport Management System</span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-orange-600">{pageMeta.section}</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-[#0B132B] via-indigo-700 to-cyan-700 bg-clip-text text-transparent truncate">
                {pageMeta.section}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Functional Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((prev) => !prev)}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                aria-label="Fleet notifications"
              >
                <Bell className="h-4 w-4" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-sm bg-orange-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {alerts.length}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-lg z-50 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <span className="font-display text-sm font-semibold text-slate-900">
                      Fleet Alerts
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {alerts.length} active
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {alerts.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-500">
                        All fleet vehicles and driver licenses are nominal.
                      </div>
                    ) : (
                      alerts.map((alert) => (
                        <button
                          key={alert.id}
                          type="button"
                          onClick={() => {
                            setAlertsOpen(false);
                            onNavigate(alert.target);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors flex items-start gap-3"
                        >
                          <AlertTriangle className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {alert.title}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">{alert.detail}</div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hidden sm:flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50 transition-colors"
            >
              <img
                src={ADMIN_AVATAR}
                alt={admin.fullName}
                referrerPolicy="no-referrer"
                className="h-7 w-7 rounded-md object-cover bg-slate-200"
              />
              <div className="text-left">
                <div className="text-xs font-semibold text-slate-900 leading-tight whitespace-nowrap">
                  {admin.fullName}
                </div>
                <div className="text-[11px] text-slate-500 leading-tight whitespace-nowrap">
                  @{admin.username}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
