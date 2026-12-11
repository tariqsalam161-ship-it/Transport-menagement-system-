import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Download, Printer } from 'lucide-react';
import { api } from '../api/client';
import { StatusTag } from '../components/StatusTag';
import type { ReportsData } from '../types';

interface ReportsPageProps {
  onNotify: (type: 'success' | 'error', message: string) => void;
}

function escapeCsv(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<unknown>>) {
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ReportsPage({ onNotify }: ReportsPageProps) {
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await api.getReports();
        setData(res);
      } catch (err: any) {
        onNotify('error', err?.message || 'Failed to load fleet reports.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
        <div className="h-64 rounded-xl border border-slate-200 bg-white animate-pulse" />
      </div>
    );
  }

  const exportVehiclesCsv = () => {
    downloadCsv(
      'fleet_vehicles_report.csv',
      [
        'Vehicle ID',
        'Name',
        'Model',
        'Registration',
        'Type',
        'Color',
        'Year',
        'Fuel',
        'Capacity',
        'Driver',
        'Status',
        'Purchase Date',
        'Rate Per Km',
      ],
      data.vehicles.map((v) => [
        v.vehicleId,
        v.vehicleName,
        v.vehicleModel,
        v.registrationNumber,
        v.vehicleType,
        v.color,
        v.manufacturingYear,
        v.fuelType,
        v.seatingCapacity,
        v.driverName,
        v.status,
        v.purchaseDate,
        v.ratePerKm.toFixed(2),
      ])
    );
    onNotify('success', 'Exported fleet_vehicles_report.csv');
  };

  const exportDriversCsv = () => {
    downloadCsv(
      'drivers_report.csv',
      ['Driver ID', 'Full Name', 'Phone', 'License Number', 'Expiry Date', 'Address', 'Assigned Vehicle'],
      data.drivers.map((d) => [
        d.driverId,
        d.fullName,
        d.phoneNumber,
        d.licenseNumber,
        d.licenseExpiryDate,
        d.address,
        d.assignedVehicle,
      ])
    );
    onNotify('success', 'Exported drivers_report.csv');
  };

  const exportTripsCsv = () => {
    downloadCsv(
      'trips_report.csv',
      ['Trip ID', 'Vehicle', 'Driver', 'Start Location', 'Destination', 'Departure', 'Return', 'Distance (km)', 'Est. Cost (PKR)', 'Status'],
      data.trips.map((t) => [
        t.tripId,
        t.vehicle,
        t.driver,
        t.startLocation,
        t.destination,
        t.departureDate,
        t.returnDate,
        t.distance.toFixed(1),
        t.estimatedCost.toFixed(2),
        t.status,
      ])
    );
    onNotify('success', 'Exported trips_report.csv');
  };

  const exportMaintenanceCsv = () => {
    downloadCsv(
      'maintenance_expenses_report.csv',
      ['Record ID', 'Vehicle', 'Type', 'Date', 'Description', 'Cost (PKR)', 'Next Service Date'],
      data.maintenance.map((m) => [
        m.recordId,
        m.vehicle,
        m.maintenanceType,
        m.maintenanceDate,
        m.description,
        m.cost.toFixed(2),
        m.nextServiceDate,
      ])
    );
    onNotify('success', 'Exported maintenance_expenses_report.csv');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Header & Export Actions */}
      <div className="no-print rounded-xl border border-slate-200 bg-white p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Executive Fleet Operations Report
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Generated directly from persistent C++ data files · Print or export CSV ledgers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportVehiclesCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Vehicles CSV</span>
          </button>
          <button
            type="button"
            onClick={exportDriversCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Drivers CSV</span>
          </button>
          <button
            type="button"
            onClick={exportTripsCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Trips CSV</span>
          </button>
          <button
            type="button"
            onClick={exportMaintenanceCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Maintenance CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Vehicles', val: data.summary.totalVehicles },
          { label: 'Available Vehicles', val: data.summary.availableVehicles },
          { label: 'Under Maintenance', val: data.summary.vehiclesUnderMaintenance },
          { label: 'Total Drivers', val: data.summary.totalDrivers },
          { label: 'Trip Records', val: data.summary.totalTrips },
          {
            label: 'Maintenance Expenses',
            val: `PKR ${data.summary.totalMaintenanceCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">{item.label}</div>
            <div className="mt-1 font-display text-xl font-bold text-slate-900 tabular-nums">
              {item.val}
            </div>
          </div>
        ))}
      </section>

      {/* Vehicles Summary */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-sm font-bold text-slate-900">
            01. Vehicle Fleet Inventory ({data.vehicles.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <th className="py-2.5 px-5">ID</th>
                <th className="py-2.5 px-4">Vehicle</th>
                <th className="py-2.5 px-4">Plate</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Driver</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-5 text-right">Rate/km</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.vehicles.map((v) => (
                <tr key={v.vehicleId}>
                  <td className="py-2.5 px-5 font-mono tabular-nums">#{v.vehicleId}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">
                    {v.vehicleName} ({v.vehicleModel})
                  </td>
                  <td className="py-2.5 px-4 font-mono">{v.registrationNumber}</td>
                  <td className="py-2.5 px-4">{v.vehicleType}</td>
                  <td className="py-2.5 px-4">{v.driverName}</td>
                  <td className="py-2.5 px-4">
                    <StatusTag status={v.status} />
                  </td>
                  <td className="py-2.5 px-5 text-right font-mono tabular-nums">
                    PKR {v.ratePerKm.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Drivers & Trips Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="font-display text-sm font-bold text-slate-900">
              02. Driver Roster ({data.drivers.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <th className="py-2.5 px-5">Name</th>
                  <th className="py-2.5 px-4">License</th>
                  <th className="py-2.5 px-4">Expiry</th>
                  <th className="py-2.5 px-5">Vehicle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.drivers.map((d) => (
                  <tr key={d.driverId}>
                    <td className="py-2.5 px-5 font-semibold text-slate-900">{d.fullName}</td>
                    <td className="py-2.5 px-4 font-mono">{d.licenseNumber}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{d.licenseExpiryDate}</td>
                    <td className="py-2.5 px-5">{d.assignedVehicle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="font-display text-sm font-bold text-slate-900">
              03. Maintenance Expenses (PKR {data.summary.totalMaintenanceCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <th className="py-2.5 px-5">Vehicle</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-5 text-right">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.maintenance.map((m) => (
                  <tr key={m.recordId}>
                    <td className="py-2.5 px-5 font-semibold text-slate-900">{m.vehicle}</td>
                    <td className="py-2.5 px-4">{m.maintenanceType}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{m.maintenanceDate}</td>
                    <td className="py-2.5 px-5 text-right font-mono font-semibold tabular-nums">
                      PKR {m.cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Trip Records */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-sm font-bold text-slate-900">
            04. Trip Records ({data.trips.length} · {data.summary.totalDistanceKm.toFixed(1)} km)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <th className="py-2.5 px-5">ID</th>
                <th className="py-2.5 px-4">Vehicle</th>
                <th className="py-2.5 px-4">Driver</th>
                <th className="py-2.5 px-4">Route</th>
                <th className="py-2.5 px-4">Departure</th>
                <th className="py-2.5 px-4 text-right">Distance</th>
                <th className="py-2.5 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.trips.map((t) => (
                <tr key={t.tripId}>
                  <td className="py-2.5 px-5 font-mono tabular-nums">#{t.tripId}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{t.vehicle}</td>
                  <td className="py-2.5 px-4">{t.driver}</td>
                  <td className="py-2.5 px-4">
                    {t.startLocation} → {t.destination}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums">{t.departureDate}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {t.distance.toFixed(1)} km
                  </td>
                  <td className="py-2.5 px-5">
                    <StatusTag status={t.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </motion.div>
  );
}
