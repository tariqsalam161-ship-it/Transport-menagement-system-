import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Edit3, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { api } from '../api/client';
import type { Driver, Vehicle } from '../types';

interface DriversPageProps {
  vehicles: Vehicle[];
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
}

interface DriverFormState {
  fullName: string;
  phoneNumber: string;
  licenseNumber: string;
  licenseExpiryDate: string;
  address: string;
  assignedVehicle: string;
}

const EMPTY_FORM: DriverFormState = {
  fullName: '',
  phoneNumber: '',
  licenseNumber: '',
  licenseExpiryDate: '2028-01-01',
  address: '',
  assignedVehicle: 'Unassigned',
};

export function DriversPage({ vehicles, onNotify, onDataChanged }: DriversPageProps) {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [form, setForm] = useState<DriverFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadDrivers = async (q = search) => {
    setLoading(true);
    try {
      const list = await api.getDrivers(q);
      setDrivers(list);
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to load drivers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDrivers(search);
    }, 150);
    return () => clearTimeout(timer);
  }, [search]);

  const openAdd = () => {
    setEditingDriver(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (d: Driver) => {
    setEditingDriver(d);
    setForm({
      fullName: d.fullName,
      phoneNumber: d.phoneNumber,
      licenseNumber: d.licenseNumber,
      licenseExpiryDate: d.licenseExpiryDate,
      address: d.address,
      assignedVehicle: d.assignedVehicle,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phoneNumber.trim() || !form.licenseNumber.trim()) {
      onNotify('error', 'Full name, phone number, and driving license number are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        licenseNumber: form.licenseNumber.trim().toUpperCase(),
        licenseExpiryDate: form.licenseExpiryDate,
        address: form.address.trim(),
        assignedVehicle: form.assignedVehicle || 'Unassigned',
      };
      if (editingDriver) {
        await api.updateDriver(editingDriver.driverId, payload);
        onNotify('success', `Driver ${payload.fullName} updated.`);
      } else {
        await api.addDriver(payload);
        onNotify('success', `Driver ${payload.fullName} added to roster.`);
      }
      setModalOpen(false);
      await loadDrivers();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to save driver.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (d: Driver) => {
    try {
      await api.deleteDriver(d.driverId);
      onNotify('success', `Removed driver ${d.fullName}.`);
      await loadDrivers();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to delete driver.');
    }
  };

  const isExpiringSoon = (expiry: string) => {
    if (!expiry) return false;
    const exp = new Date(expiry);
    const soon = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);
    return !Number.isNaN(exp.getTime()) && exp <= soon;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search driver name, license, phone, vehicle..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
          />
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Driver</span>
        </button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5">Driver ID</th>
                <th className="py-3.5 px-4">Full Name</th>
                <th className="py-3.5 px-4">Phone Number</th>
                <th className="py-3.5 px-4">License Number</th>
                <th className="py-3.5 px-4">Expiry Date</th>
                <th className="py-3.5 px-4">Address</th>
                <th className="py-3.5 px-4">Assigned Vehicle</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    Loading drivers...
                  </td>
                </tr>
              ) : drivers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-700">No drivers found.</p>
                  </td>
                </tr>
              ) : (
                drivers.map((d) => {
                  const expiring = isExpiringSoon(d.licenseExpiryDate);
                  return (
                    <tr key={d.driverId} className="hover:bg-slate-50/75 transition-colors">
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                        #{d.driverId}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{d.fullName}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums">
                        {d.phoneNumber}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-800">
                        {d.licenseNumber}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                        <span className={expiring ? 'font-semibold text-orange-700' : 'text-slate-700'}>
                          {d.licenseExpiryDate}
                        </span>
                        {expiring && (
                          <span className="ml-1.5 text-[11px] font-sans font-semibold text-orange-700">
                            · Renew Soon
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[200px] truncate">
                        {d.address}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-sm font-medium text-slate-900">{d.assignedVehicle}</div>
                        {d.linkedVehicleReg && (
                          <div className="font-mono text-[11px] text-slate-500">
                            {d.linkedVehicleReg}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(d)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-cyan-700 transition-colors"
                            title="Edit Driver"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(d)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Delete Driver"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {editingDriver ? `Edit Driver #${editingDriver.driverId}` : 'Add Driver'}
                </h3>
                <p className="text-xs text-slate-500">Persists directly to drivers.txt</p>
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
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Jordan Alvarez"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.phoneNumber}
                    onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                    placeholder="+1 (555) 201-9988"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Driving License Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.licenseNumber}
                    onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                    placeholder="CDL-442190-TX"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    License Expiry Date
                  </label>
                  <input
                    type="date"
                    value={form.licenseExpiryDate}
                    onChange={(e) => setForm({ ...form, licenseExpiryDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Vehicle
                  </label>
                  <select
                    value={form.assignedVehicle}
                    onChange={(e) => setForm({ ...form, assignedVehicle: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="Unassigned">Unassigned</option>
                    {vehicles.map((v) => (
                      <option key={v.vehicleId} value={v.vehicleName}>
                        {v.vehicleName} ({v.registrationNumber})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="310 Commerce St, Dallas, TX"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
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
                  className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingDriver ? 'Update Driver' : 'Add Driver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}
