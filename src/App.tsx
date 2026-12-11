import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { api, setAuthToken } from './api/client';
import { AppShell } from './components/AppShell';
import { ChallansPage } from './pages/ChallansPage';
import { DashboardPage } from './pages/DashboardPage';
import { DriversPage } from './pages/DriversPage';
import { LiveDetailsPage } from './pages/LiveDetailsPage';
import { LoginPage } from './pages/LoginPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TripsPage } from './pages/TripsPage';
import { VehiclesPage } from './pages/VehiclesPage';
import type { ActivePage, AdminProfile, DashboardData, Driver, Vehicle } from './types';

interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [selectedLiveVehicleId, setSelectedLiveVehicleId] = useState<number | null>(null);

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  }, []);

  const refreshSharedData = useCallback(async () => {
    setLoadingDashboard(true);
    try {
      const [dash, vehList, drvList] = await Promise.all([
        api.getDashboard(),
        api.getVehicles(),
        api.getDrivers(),
      ]);
      setDashboardData(dash);
      setVehicles(vehList);
      setDrivers(drvList);
    } catch (err: any) {
      notify('error', err?.message || 'Failed to synchronize fleet data.');
    } finally {
      setLoadingDashboard(false);
    }
  }, [notify]);

  useEffect(() => {
    (async () => {
      try {
        const profile = await api.checkSession();
        setAdmin(profile);
      } catch {
        setAdmin(null);
      } finally {
        setCheckingSession(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (admin) {
      refreshSharedData();
    }
  }, [admin, refreshSharedData]);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network logout errors and clear local session
    }
    setAuthToken(null);
    setAdmin(null);
    setDashboardData(null);
    setActivePage('dashboard');
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#0B132B] flex items-center justify-center text-slate-300 text-sm">
        Initializing Transport Management System...
      </div>
    );
  }

  if (!admin) {
    return <LoginPage onLoginSuccess={(profile) => setAdmin(profile)} />;
  }

  return (
    <>
      <AppShell
        activePage={activePage}
        onNavigate={setActivePage}
        admin={admin}
        dashboardSummary={dashboardData}
        onLogout={handleLogout}
      >
        {activePage === 'dashboard' && (
          <DashboardPage
            admin={admin}
            data={dashboardData}
            loading={loadingDashboard}
            onNavigate={setActivePage}
          />
        )}
        {activePage === 'live' && (
          <LiveDetailsPage
            initialVehicleId={selectedLiveVehicleId}
            onNotify={notify}
            onDataChanged={refreshSharedData}
            onNavigate={setActivePage}
          />
        )}
        {activePage === 'vehicles' && (
          <VehiclesPage
            drivers={drivers}
            onNotify={notify}
            onDataChanged={refreshSharedData}
            onInspectLive={(vehicleId) => {
              setSelectedLiveVehicleId(vehicleId);
              setActivePage('live');
            }}
          />
        )}
        {activePage === 'drivers' && (
          <DriversPage
            vehicles={vehicles}
            onNotify={notify}
            onDataChanged={refreshSharedData}
          />
        )}
        {activePage === 'trips' && (
          <TripsPage
            vehicles={vehicles}
            drivers={drivers}
            onNotify={notify}
            onDataChanged={refreshSharedData}
          />
        )}
        {activePage === 'challans' && (
          <ChallansPage
            vehicles={vehicles}
            drivers={drivers}
            onNotify={notify}
            onNavigate={setActivePage}
          />
        )}
        {activePage === 'maintenance' && (
          <MaintenancePage
            vehicles={vehicles}
            onNotify={notify}
            onDataChanged={refreshSharedData}
          />
        )}
        {activePage === 'reports' && <ReportsPage onNotify={notify} />}
        {activePage === 'settings' && (
          <SettingsPage
            admin={admin}
            onAdminUpdated={setAdmin}
            onNotify={notify}
            onLogout={handleLogout}
          />
        )}
      </AppShell>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg flex items-start gap-3">
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          )}
          <span className="text-xs font-medium text-slate-800 flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-700"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
