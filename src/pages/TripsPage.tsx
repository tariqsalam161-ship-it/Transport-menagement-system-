import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Edit3, Plus, Route, Trash2, X } from 'lucide-react';
import { api } from '../api/client';
import { StatusTag } from '../components/StatusTag';
import type { Driver, Trip, TripStatus, Vehicle } from '../types';

interface TripsPageProps {
  vehicles: Vehicle[];
  drivers: Driver[];
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

interface TripFormState {
  vehicle: string;
  driver: string;
  startLocation: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  distance: string;
  status: TripStatus;
}

export function TripsPage({ vehicles, drivers, onNotify, onDataChanged }: TripsPageProps) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<TripFormState>({
    vehicle: '',
    driver: '',
    startLocation: '',
    destination: '',
    departureDate: new Date().toISOString().slice(0, 10),
    returnDate: new Date().toISOString().slice(0, 10),
    distance: '120',
    status: 'Scheduled',
  });

  const loadTrips = async () => {
    setLoading(true);
    try {
      const list = await api.getTrips();
      setTrips(list);
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to load trips.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  const openAdd = () => {
    setEditingTrip(null);
    setForm({
      vehicle: vehicles[0]?.vehicleName || '',
      driver: drivers[0]?.fullName || '',
      startLocation: '',
      destination: '',
      departureDate: new Date().toISOString().slice(0, 10),
      returnDate: new Date().toISOString().slice(0, 10),
      distance: '120',
      status: 'Scheduled',
    });
    setModalOpen(true);
  };

  const openEdit = (t: Trip) => {
    setEditingTrip(t);
    setForm({
      vehicle: t.vehicle,
      driver: t.driver,
      startLocation: t.startLocation,
      destination: t.destination,
      departureDate: t.departureDate,
      returnDate: t.returnDate,
      distance: String(t.distance),
      status: t.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const dist = Number(form.distance);
    if (!form.vehicle || !form.driver || !form.startLocation.trim() || !form.destination.trim()) {
      onNotify('error', 'Vehicle, driver, starting location, and destination are required.');
      return;
    }
    if (!Number.isFinite(dist) || dist <= 0) {
      onNotify('error', 'Distance must be a positive number.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        vehicle: form.vehicle,
        driver: form.driver,
        startLocation: form.startLocation.trim(),
        destination: form.destination.trim(),
        departureDate: form.departureDate,
        returnDate: form.returnDate,
        distance: dist,
        status: form.status,
      };
      if (editingTrip) {
        await api.updateTrip(editingTrip.tripId, payload);
        onNotify('success', `Trip #${editingTrip.tripId} updated.`);
      } else {
        await api.addTrip(payload);
        onNotify('success', 'New trip scheduled and saved.');
      }
      setModalOpen(false);
      await loadTrips();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to save trip.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: Trip) => {
    try {
      await api.deleteTrip(t.tripId);
      onNotify('success', `Deleted trip #${t.tripId}.`);
      await loadTrips();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to delete trip.');
    }
  };

  const filtered = trips.filter((t) => statusFilter === 'All' || t.status === statusFilter);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {['All', 'Scheduled', 'In Progress', 'Completed', 'Cancelled'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-600 hover:bg-orange-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Create New Trip</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5">Trip ID</th>
                <th className="py-3.5 px-4">Vehicle</th>
                <th className="py-3.5 px-4">Driver</th>
                <th className="py-3.5 px-4">Origin → Destination</th>
                <th className="py-3.5 px-4">Schedule</th>
                <th className="py-3.5 px-4 text-right">Distance</th>
                <th className="py-3.5 px-4 text-right">Est. Cost</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    Loading trip history...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <Route className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-700">No trips match this filter.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.tripId} className="hover:bg-slate-50/75 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      #{t.tripId}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{t.vehicle}</div>
                      {t.vehicleType && (
                        <div className="text-xs text-slate-500">{t.vehicleType}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{t.driver}</td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {t.startLocation} → {t.destination}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums">
                      <div>Dep: {t.departureDate}</div>
                      <div>Ret: {t.returnDate}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {t.distance.toFixed(1)} km
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      PKR {t.estimatedCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusTag status={t.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-cyan-700 transition-colors"
                          title="Edit Trip"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(t)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="Delete Trip"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {editingTrip ? `Update Trip #${editingTrip.tripId}` : 'Create New Trip'}
                </h3>
                <p className="text-xs text-slate-500">
                  Aggregates Vehicle and Driver objects to compute polymorphic operational cost
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vehicle *
                  </label>
                  <select
                    required
                    value={form.vehicle}
                    onChange={(e) => setForm({ ...form, vehicle: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="">Select vehicle</option>
                    {vehicles.map((v) => (
                      <option key={v.vehicleId} value={v.vehicleName}>
                        {v.vehicleName} ({v.vehicleType})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Driver *
                  </label>
                  <select
                    required
                    value={form.driver}
                    onChange={(e) => setForm({ ...form, driver: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="">Select driver</option>
                    {drivers.map((d) => (
                      <option key={d.driverId} value={d.fullName}>
                        {d.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Starting Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.startLocation}
                    onChange={(e) => setForm({ ...form, startLocation: e.target.value })}
                    placeholder="Chicago Hub"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Destination *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.destination}
                    onChange={(e) => setForm({ ...form, destination: e.target.value })}
                    placeholder="Detroit Distribution Center"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Departure Date
                  </label>
                  <input
                    type="date"
                    value={form.departureDate}
                    onChange={(e) => setForm({ ...form, departureDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Return Date
                  </label>
                  <input
                    type="date"
                    value={form.returnDate}
                    onChange={(e) => setForm({ ...form, returnDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Distance (km) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={form.distance}
                    onChange={(e) => setForm({ ...form, distance: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trip Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as TripStatus })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-orange-600 hover:bg-orange-700 px-5 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingTrip ? 'Update Trip' : 'Schedule Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}
