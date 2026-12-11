import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Plus, Trash2, Wrench } from 'lucide-react';
import { api } from '../api/client';
import type { MaintenanceRecord, Vehicle } from '../types';

interface MaintenancePageProps {
  vehicles: Vehicle[];
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

export function MaintenancePage({ vehicles, onNotify, onDataChanged }: MaintenancePageProps) {
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [vehicle, setVehicle] = useState('');
  const [maintenanceType, setMaintenanceType] = useState('Preventive Inspection');
  const [maintenanceDate, setMaintenanceDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [cost, setCost] = useState('');
  const [nextServiceDate, setNextServiceDate] = useState('');

  const loadRecords = async () => {
    setLoading(true);
    try {
      const list = await api.getMaintenance();
      setRecords(list);
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to load maintenance history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  useEffect(() => {
    if (!vehicle && vehicles.length > 0) {
      setVehicle(vehicles[0].vehicleName);
    }
  }, [vehicles, vehicle]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericCost = Number(cost);
    if (!vehicle || !maintenanceType.trim()) {
      onNotify('error', 'Vehicle and maintenance type are required.');
      return;
    }
    if (!Number.isFinite(numericCost) || numericCost < 0) {
      onNotify('error', 'Maintenance cost must be a valid non-negative number.');
      return;
    }

    setSaving(true);
    try {
      await api.addMaintenance({
        vehicle,
        maintenanceType: maintenanceType.trim(),
        maintenanceDate,
        description: description.trim(),
        cost: numericCost,
        nextServiceDate,
      });
      onNotify('success', `Logged maintenance record for ${vehicle}.`);
      setDescription('');
      setCost('');
      setNextServiceDate('');
      await loadRecords();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to add maintenance record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (rec: MaintenanceRecord) => {
    try {
      await api.deleteMaintenance(rec.recordId);
      onNotify('success', `Deleted maintenance record #${rec.recordId}.`);
      await loadRecords();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to delete maintenance record.');
    }
  };

  const totalCost = records.reduce((sum, r) => sum + r.cost, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="grid grid-cols-1 xl:grid-cols-12 gap-6"
    >
      {/* Left Form: Add Maintenance Record */}
      <section className="xl:col-span-4 rounded-xl border border-slate-200 bg-white p-6 h-fit">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Add Maintenance Record
            </h2>
            <p className="text-xs text-slate-500">Log vehicle service to maintenance.txt</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Vehicle Selection *
            </label>
            <select
              required
              value={vehicle}
              onChange={(e) => setVehicle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value="">Select a vehicle</option>
              {vehicles.map((v) => (
                <option key={v.vehicleId} value={v.vehicleName}>
                  {v.vehicleName} ({v.registrationNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Maintenance Type *
            </label>
            <select
              value={maintenanceType}
              onChange={(e) => setMaintenanceType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value="Preventive Inspection">Preventive Inspection</option>
              <option value="Engine & Oil Service">Engine & Oil Service</option>
              <option value="Tire & Axle Service">Tire & Axle Service</option>
              <option value="Brake System Overhaul">Brake System Overhaul</option>
              <option value="Battery & Diagnostics">Battery & Diagnostics</option>
              <option value="Transmission Service">Transmission Service</option>
              <option value="Refrigeration Unit Overhaul">Refrigeration Unit Overhaul</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Maintenance Date
              </label>
              <input
                type="date"
                value={maintenanceDate}
                onChange={(e) => setMaintenanceDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cost (PKR) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="450.00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Next Service Date
            </label>
            <input
              type="date"
              value={nextServiceDate}
              onChange={(e) => setNextServiceDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail parts replaced, diagnostics, or inspection notes..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{saving ? 'Logging...' : 'Save Maintenance Record'}</span>
          </button>
        </form>
      </section>

      {/* Right Table: Maintenance History */}
      <section className="xl:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Maintenance History
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {records.length} service records logged
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">Total Maintenance Spend</div>
            <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              PKR {totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5">ID</th>
                <th className="py-3.5 px-4">Vehicle</th>
                <th className="py-3.5 px-4">Service Type & Notes</th>
                <th className="py-3.5 px-4">Service Date</th>
                <th className="py-3.5 px-4">Next Due</th>
                <th className="py-3.5 px-4 text-right">Cost</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Loading maintenance records...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No maintenance records logged yet.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.recordId} className="hover:bg-slate-50/75 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      #{r.recordId}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{r.vehicle}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800">{r.maintenanceType}</div>
                      {r.description && (
                        <div className="text-xs text-slate-500 max-w-xs truncate">
                          {r.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums">
                      {r.maintenanceDate}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums">
                      {r.nextServiceDate || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      PKR {r.cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                        title="Delete Maintenance Record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
