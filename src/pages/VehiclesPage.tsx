import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Bus,
  Car,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { StatusTag } from '../components/StatusTag';
import type { Driver, Vehicle, VehicleStatus, VehicleType } from '../types';

interface VehiclesPageProps {
  drivers: Driver[];
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
  onInspectLive?: (vehicleId: number) => void;
}

interface VehicleFormState {
  vehicleName: string;
  vehicleModel: string;
  registrationNumber: string;
  vehicleType: VehicleType;
  color: string;
  manufacturingYear: string;
  fuelType: string;
  seatingCapacity: string;
  driverName: string;
  status: VehicleStatus;
  purchaseDate: string;
  specialtyDetail: string;
}

const EMPTY_FORM: VehicleFormState = {
  vehicleName: '',
  vehicleModel: '',
  registrationNumber: '',
  vehicleType: 'Car',
  color: '',
  manufacturingYear: '2026',
  fuelType: 'Diesel',
  seatingCapacity: '5',
  driverName: 'Unassigned',
  status: 'Available',
  purchaseDate: new Date().toISOString().slice(0, 10),
  specialtyDetail: '',
};

export function VehiclesPage({ drivers, onNotify, onDataChanged, onInspectLive }: VehiclesPageProps) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [viewingVehicle, setViewingVehicle] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<VehicleFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadVehicles = async (q = search, t = typeFilter, s = statusFilter) => {
    setLoading(true);
    try {
      const list = await api.getVehicles({ search: q, type: t, status: s });
      setVehicles(list);
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to load vehicles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadVehicles(search, typeFilter, statusFilter);
    }, 150);
    return () => clearTimeout(timer);
  }, [search, typeFilter, statusFilter]);

  const openAddModal = () => {
    setEditingVehicle(null);
    setForm({ ...EMPTY_FORM, purchaseDate: new Date().toISOString().slice(0, 10) });
    setModalOpen(true);
  };

  const openEditModal = (v: Vehicle) => {
    setEditingVehicle(v);
    setForm({
      vehicleName: v.vehicleName,
      vehicleModel: v.vehicleModel,
      registrationNumber: v.registrationNumber,
      vehicleType: v.vehicleType,
      color: v.color,
      manufacturingYear: String(v.manufacturingYear),
      fuelType: v.fuelType,
      seatingCapacity: String(v.seatingCapacity),
      driverName: v.driverName,
      status: v.status,
      purchaseDate: v.purchaseDate,
      specialtyDetail: v.specialtyDetail || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.vehicleName.trim() || !form.vehicleModel.trim() || !form.registrationNumber.trim()) {
      onNotify('error', 'Vehicle Name, Model, and Registration Number are required.');
      return;
    }
    const year = Number(form.manufacturingYear);
    const cap = Number(form.seatingCapacity);
    if (!Number.isInteger(year) || year < 1980 || year > 2030) {
      onNotify('error', 'Manufacturing year must be between 1980 and 2030.');
      return;
    }
    if (!Number.isInteger(cap) || cap < 1 || cap > 120) {
      onNotify('error', 'Seating capacity must be between 1 and 120.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        vehicleName: form.vehicleName.trim(),
        vehicleModel: form.vehicleModel.trim(),
        registrationNumber: form.registrationNumber.trim().toUpperCase(),
        vehicleType: form.vehicleType,
        color: form.color.trim() || 'White',
        manufacturingYear: year,
        fuelType: form.fuelType,
        seatingCapacity: cap,
        driverName: form.driverName || 'Unassigned',
        status: form.status,
        purchaseDate: form.purchaseDate,
        specialtyDetail: form.specialtyDetail.trim(),
      };

      if (editingVehicle) {
        await api.updateVehicle(editingVehicle.vehicleId, payload);
        onNotify('success', `Vehicle ${payload.vehicleName} updated successfully.`);
      } else {
        await api.addVehicle(payload);
        onNotify('success', `Vehicle ${payload.vehicleName} added to fleet.`);
      }
      setModalOpen(false);
      await loadVehicles();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err?.message || 'Unable to save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (v: Vehicle) => {
    try {
      await api.deleteVehicle(v.vehicleId);
      onNotify('success', `Removed ${v.vehicleName} (${v.registrationNumber}).`);
      await loadVehicles();
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to delete vehicle.');
    }
  };

  const typeIcon = (t: VehicleType) => {
    if (t === 'Bus') return <Bus className="h-4 w-4 text-indigo-600 shrink-0" />;
    if (t === 'Truck') return <Truck className="h-4 w-4 text-orange-600 shrink-0" />;
    return <Car className="h-4 w-4 text-cyan-600 shrink-0" />;
  };

  const specialtyLabel =
    form.vehicleType === 'Car'
      ? 'Body Style (e.g. Executive Sedan)'
      : form.vehicleType === 'Bus'
      ? 'Route Class (e.g. Intercity Coach)'
      : 'Payload Capacity (Tons, e.g. 22.5)';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, plate, model, driver..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {['All', 'Car', 'Bus', 'Truck'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  typeFilter === type
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by vehicle status"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-600 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Available">Available</option>
            <option value="In Use">In Use</option>
            <option value="Under Maintenance">Under Maintenance</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Vehicle</span>
        </button>
      </div>

      {/* Vehicles Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5">ID</th>
                <th className="py-3.5 px-4">Vehicle</th>
                <th className="py-3.5 px-4">Registration</th>
                <th className="py-3.5 px-4">Type & Specs</th>
                <th className="py-3.5 px-4">Driver</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Purchase Date</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    Loading vehicles...
                  </td>
                </tr>
              ) : vehicles.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <p className="text-sm font-medium text-slate-700">No vehicles match your filter.</p>
                    <button
                      type="button"
                      onClick={openAddModal}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add First Vehicle</span>
                    </button>
                  </td>
                </tr>
              ) : (
                vehicles.map((v) => (
                  <tr key={v.vehicleId} className="hover:bg-slate-50/75 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      #{v.vehicleId}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        {typeIcon(v.vehicleType)}
                        <div>
                          <div className="font-semibold text-slate-900">{v.vehicleName}</div>
                          <div className="text-xs text-slate-500">
                            {v.vehicleModel} · {v.color} · {v.manufacturingYear}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-800">
                      {v.registrationNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-medium text-slate-800">
                        {v.vehicleType} · {v.fuelType}
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {v.seatingCapacity} seats · PKR {v.ratePerKm.toFixed(2)}/km
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{v.driverName}</td>
                    <td className="py-3.5 px-4">
                      <StatusTag status={v.status} />
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums">
                      {v.purchaseDate}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {onInspectLive && (
                          <button
                            type="button"
                            onClick={() => onInspectLive(v.vehicleId)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200/80 transition-colors cursor-pointer"
                            title="Check Live Car Details"
                            aria-label={`Check live details for ${v.vehicleName}`}
                          >
                            <Activity className="h-3.5 w-3.5" />
                            <span>Live</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setViewingVehicle(v)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-700 transition-colors"
                          title="View Vehicle Details"
                          aria-label={`View ${v.vehicleName}`}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(v)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-cyan-700 transition-colors"
                          title="Edit Vehicle"
                          aria-label={`Edit ${v.vehicleName}`}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(v)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="Delete Vehicle"
                          aria-label={`Delete ${v.vehicleName}`}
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

      {/* Add / Edit Vehicle Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {editingVehicle ? `Edit Vehicle #${editingVehicle.vehicleId}` : 'Add New Vehicle'}
                </h3>
                <p className="text-xs text-slate-500">
                  Instantiates polymorphic Car, Bus, or Truck C++ record in vehicles.txt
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
                    Vehicle Type
                  </label>
                  <select
                    value={form.vehicleType}
                    onChange={(e) => setForm({ ...form, vehicleType: e.target.value as VehicleType })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="Car">Car</option>
                    <option value="Bus">Bus</option>
                    <option value="Truck">Truck</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Registration Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.registrationNumber}
                    onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                    placeholder="BAA-234"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vehicle Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.vehicleName}
                    onChange={(e) => setForm({ ...form, vehicleName: e.target.value })}
                    placeholder="BAA 234 (6 wheeler)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vehicle Model *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.vehicleModel}
                    onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })}
                    placeholder="Volvo S90"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Color</label>
                  <input
                    type="text"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    placeholder="Midnight Navy"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Manufacturing Year *
                  </label>
                  <input
                    type="number"
                    min={1980}
                    max={2030}
                    required
                    value={form.manufacturingYear}
                    onChange={(e) => setForm({ ...form, manufacturingYear: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fuel Type
                  </label>
                  <select
                    value={form.fuelType}
                    onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="Diesel">Diesel</option>
                    <option value="Electric">Electric</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Gasoline">Gasoline</option>
                    <option value="CNG">CNG</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Seating Capacity *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    required
                    value={form.seatingCapacity}
                    onChange={(e) => setForm({ ...form, seatingCapacity: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Driver
                  </label>
                  <select
                    value={form.driverName}
                    onChange={(e) => setForm({ ...form, driverName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="Unassigned">Unassigned</option>
                    {drivers.map((d) => (
                      <option key={d.driverId} value={d.fullName}>
                        {d.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vehicle Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as VehicleStatus })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="Available">Available</option>
                    <option value="In Use">In Use</option>
                    <option value="Under Maintenance">Under Maintenance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Purchase Date
                  </label>
                  <input
                    type="date"
                    value={form.purchaseDate}
                    onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {specialtyLabel}
                  </label>
                  <input
                    type="text"
                    value={form.specialtyDetail}
                    onChange={(e) => setForm({ ...form, specialtyDetail: e.target.value })}
                    placeholder={form.vehicleType === 'Truck' ? '22.5' : 'Optional detail'}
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
                  {saving ? 'Saving...' : editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Vehicle Details Modal */}
      {viewingVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-3">
                {typeIcon(viewingVehicle.vehicleType)}
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {viewingVehicle.vehicleName}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    #{viewingVehicle.vehicleId} · {viewingVehicle.registrationNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingVehicle(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-medium text-slate-500">Operational Status</span>
                <StatusTag status={viewingVehicle.status} />
              </div>

              <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Model</div>
                  <div className="font-medium text-slate-900">{viewingVehicle.vehicleModel}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Category (C++ Subclass)</div>
                  <div className="font-medium text-slate-900">{viewingVehicle.vehicleType}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Color & Year</div>
                  <div className="font-medium text-slate-900 tabular-nums">
                    {viewingVehicle.color} · {viewingVehicle.manufacturingYear}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Fuel & Seating</div>
                  <div className="font-medium text-slate-900 tabular-nums">
                    {viewingVehicle.fuelType} · {viewingVehicle.seatingCapacity} seats
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Assigned Driver</div>
                  <div className="font-medium text-slate-900">{viewingVehicle.driverName}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Purchase Date</div>
                  <div className="font-mono text-xs font-medium text-slate-900 tabular-nums mt-0.5">
                    {viewingVehicle.purchaseDate}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Polymorphic Rate / km</div>
                  <div className="font-mono font-semibold text-indigo-700 tabular-nums">
                    PKR {viewingVehicle.ratePerKm.toFixed(2)}/km
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Operational Profile</div>
                  <div className="font-medium text-slate-900 text-xs mt-0.5">
                    {viewingVehicle.operationalProfile}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                {onInspectLive && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = viewingVehicle.vehicleId;
                      setViewingVehicle(null);
                      onInspectLive(id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700 cursor-pointer"
                  >
                    <Activity className="h-3.5 w-3.5" />
                    <span>Check Live Details</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewingVehicle(null)}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
