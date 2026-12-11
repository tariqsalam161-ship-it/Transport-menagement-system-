import { motion } from 'motion/react';
import {
  Activity,
  ArrowUpRight,
  Car,
  CheckCircle2,
  Navigation,
  ReceiptText,
  Route,
  Users,
  Wrench,
} from 'lucide-react';
import {
  AvailabilityDonutChart,
  MonthlyTripsBarChart,
  VehicleCategoriesChart,
} from '../components/Charts';
import { StatusTag } from '../components/StatusTag';
import type { ActivePage, AdminProfile, DashboardData } from '../types';

interface DashboardPageProps {
  admin: AdminProfile;
  data: DashboardData | null;
  loading: boolean;
  onNavigate: (page: ActivePage) => void;
}

export function DashboardPage({ admin, data, loading, onNavigate }: DashboardPageProps) {
  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-28 rounded-xl border border-slate-200 bg-white animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-72 rounded-xl border border-slate-200 bg-white animate-pulse" />
          <div className="h-72 rounded-xl border border-slate-200 bg-white animate-pulse" />
          <div className="h-72 rounded-xl border border-slate-200 bg-white animate-pulse" />
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Vehicles',
      value: data.stats.totalVehicles,
      sub: 'Registered fleet',
      icon: Car,
      iconBg: 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm',
      valueColor: 'text-indigo-950',
      cardSurface: 'bg-gradient-to-br from-indigo-50 via-white to-indigo-100/70 border-indigo-200 hover:border-indigo-400 hover:shadow-md',
      target: 'vehicles' as ActivePage,
    },
    {
      label: 'Available Vehicles',
      value: data.stats.availableVehicles,
      sub: 'Ready for dispatch',
      icon: CheckCircle2,
      iconBg: 'bg-gradient-to-br from-cyan-600 to-teal-600 text-white shadow-sm',
      valueColor: 'text-cyan-950',
      cardSurface: 'bg-gradient-to-br from-cyan-50 via-white to-sky-100/70 border-cyan-200 hover:border-cyan-400 hover:shadow-md',
      target: 'vehicles' as ActivePage,
    },
    {
      label: 'Vehicles In Use',
      value: data.stats.vehiclesInUse,
      sub: 'Active on route',
      icon: Navigation,
      iconBg: 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-sm',
      valueColor: 'text-purple-950',
      cardSurface: 'bg-gradient-to-br from-purple-50 via-white to-fuchsia-100/60 border-purple-200 hover:border-purple-400 hover:shadow-md',
      target: 'trips' as ActivePage,
    },
    {
      label: 'Total Drivers',
      value: data.stats.totalDrivers,
      sub: 'Licensed operators',
      icon: Users,
      iconBg: 'bg-gradient-to-br from-[#0B132B] to-indigo-900 text-white shadow-sm',
      valueColor: 'text-slate-900',
      cardSurface: 'bg-gradient-to-br from-slate-100 via-white to-indigo-50/80 border-slate-300 hover:border-indigo-400 hover:shadow-md',
      target: 'drivers' as ActivePage,
    },
    {
      label: 'Maintenance Records',
      value: data.stats.totalMaintenance,
      sub: `PKR ${data.stats.totalMaintenanceCost.toLocaleString('en-US', { minimumFractionDigits: 0 })} total spend`,
      icon: Wrench,
      iconBg: 'bg-gradient-to-br from-orange-500 to-rose-600 text-white shadow-sm',
      valueColor: 'text-orange-950',
      cardSurface: 'bg-gradient-to-br from-orange-50 via-white to-amber-100/70 border-orange-200 hover:border-orange-400 hover:shadow-md',
      target: 'maintenance' as ActivePage,
    },
    {
      label: 'Total Trips',
      value: data.stats.totalTrips,
      sub: `${data.stats.totalDistanceKm.toLocaleString('en-US', { maximumFractionDigits: 0 })} km logged`,
      icon: Route,
      iconBg: 'bg-gradient-to-br from-emerald-600 to-cyan-600 text-white shadow-sm',
      valueColor: 'text-emerald-950',
      cardSurface: 'bg-gradient-to-br from-emerald-50 via-white to-teal-100/70 border-emerald-200 hover:border-emerald-400 hover:shadow-md',
      target: 'trips' as ActivePage,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Welcome Banner */}
      <section className="rounded-2xl bg-[radial-gradient(circle_at_top_right,_rgba(34,211,238,0.22),_transparent_45%),radial-gradient(circle_at_bottom_left,_rgba(249,115,22,0.18),_transparent_40%),linear-gradient(120deg,_#0B132B_0%,_#312E81_52%,_#0E7490_100%)] px-7 py-8 sm:px-9 sm:py-9 text-white shadow-lg border border-indigo-400/20 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="space-y-2">
          <p className="text-sm font-semibold tracking-wide text-cyan-300">
            {admin.department} · {admin.role}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-tight text-white [text-wrap:balance]">
            Welcome back, {admin.fullName}
          </h2>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
            Monitor live vehicle utilization, dispatch routes, driver compliance, and preventive maintenance costs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('live')}
            className="inline-flex items-center gap-2 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-xs px-4 py-2 text-xs font-semibold text-white transition-all whitespace-nowrap cursor-pointer"
          >
            <Activity className="h-3.5 w-3.5 text-cyan-300" />
            <span>Live Car Details</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('vehicles')}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 border border-cyan-300/40 shadow-sm px-4 py-2 text-xs font-semibold text-white transition-all whitespace-nowrap cursor-pointer"
          >
            <span>Manage Fleet</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('trips')}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 hover:bg-orange-500 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Schedule Trip</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('challans')}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <ReceiptText className="h-3.5 w-3.5" />
            <span>Create Challan</span>
          </button>
        </div>
      </section>

      {/* 6 Statistic Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.target)}
              className={`text-left rounded-xl border p-5 shadow-xs transition-all group cursor-pointer ${card.cardSurface}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-700 transition-colors" />
              </div>
              <div className={`text-2xl font-bold tabular-nums font-display ${card.valueColor}`}>
                {card.value}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-800">{card.label}</div>
              <div className="mt-0.5 text-xs text-slate-600 tabular-nums">{card.sub}</div>
            </button>
          );
        })}
      </section>

      {/* 3 Interactive Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-cyan-200/80 bg-gradient-to-b from-cyan-50/50 via-white to-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Vehicle Availability
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Live fleet operational readiness</p>
            </div>
          </div>
          <AvailabilityDonutChart
            available={data.stats.availableVehicles}
            inUse={data.stats.vehiclesInUse}
            maintenance={data.stats.vehiclesUnderMaintenance}
          />
        </div>

        <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-b from-indigo-50/50 via-white to-white p-6 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">Monthly Trips</h3>
              <p className="text-xs text-slate-500 mt-0.5">Completed & scheduled dispatches</p>
            </div>
          </div>
          <MonthlyTripsBarChart data={data.monthlyTrips} />
        </div>

        <div className="rounded-xl border border-orange-200/80 bg-gradient-to-b from-orange-50/50 via-white to-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Vehicle Categories
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Car, Bus, and Truck distribution</p>
            </div>
          </div>
          <VehicleCategoriesChart categories={data.categories} />
        </div>
      </section>

      {/* Recent Trips Table */}
      <section className="rounded-xl border border-indigo-200/80 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-indigo-50/85 via-white to-cyan-50/80 border-b border-indigo-200/70">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">Recent Trips</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Latest dispatches and polymorphic operational cost estimates
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('trips')}
            className="rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors whitespace-nowrap"
          >
            View All Trips
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Trip ID</th>
                <th className="py-3 px-4">Vehicle</th>
                <th className="py-3 px-4">Driver</th>
                <th className="py-3 px-4">Route</th>
                <th className="py-3 px-4">Departure</th>
                <th className="py-3 px-4 text-right">Distance</th>
                <th className="py-3 px-4 text-right">Est. Cost</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {data.recentTrips.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No trips scheduled yet.
                  </td>
                </tr>
              ) : (
                data.recentTrips.map((trip) => (
                  <tr key={trip.tripId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-6 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      #{trip.tripId}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{trip.vehicle}</td>
                    <td className="py-3 px-4 text-slate-600">{trip.driver}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {trip.startLocation} → {trip.destination}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                      {trip.departureDate}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {trip.distance.toFixed(1)} km
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      PKR {trip.estimatedCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-6">
                      <StatusTag status={trip.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </motion.div>
  );
}
