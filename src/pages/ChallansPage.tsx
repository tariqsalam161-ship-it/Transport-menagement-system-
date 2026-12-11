import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  CircleDollarSign,
  Download,
  FileSpreadsheet,
  Printer,
  ReceiptText,
  Scale,
  Search,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { StatusTag } from '../components/StatusTag';
import type { ActivePage, Challan, ChallanStatus, Driver, Vehicle } from '../types';

interface ChallansPageProps {
  vehicles: Vehicle[];
  drivers: Driver[];
  onNotify: (type: 'success' | 'error', message: string) => void;
  onNavigate: (page: ActivePage) => void;
}

interface WheelerTier {
  wheels: number;
  label: string;
  subtitle: string;
  ratePerKm: number;
  loadRatePerTonKm: number;
  surcharge: number;
}

const WHEELER_TIERS: WheelerTier[] = [
  {
    wheels: 4,
    label: '4-Wheeler',
    subtitle: 'Car / Light Van',
    ratePerKm: 65,
    loadRatePerTonKm: 18,
    surcharge: 1500,
  },
  {
    wheels: 6,
    label: '6-Wheeler',
    subtitle: 'Mini Truck',
    ratePerKm: 115,
    loadRatePerTonKm: 28,
    surcharge: 4000,
  },
  {
    wheels: 10,
    label: '10-Wheeler',
    subtitle: 'Freight Truck',
    ratePerKm: 185,
    loadRatePerTonKm: 42,
    surcharge: 8500,
  },
  {
    wheels: 14,
    label: '14-Wheeler',
    subtitle: 'Heavy Carrier',
    ratePerKm: 265,
    loadRatePerTonKm: 58,
    surcharge: 15000,
  },
  {
    wheels: 18,
    label: '18-Wheeler',
    subtitle: 'Articulated Trailer',
    ratePerKm: 360,
    loadRatePerTonKm: 78,
    surcharge: 24000,
  },
  {
    wheels: 22,
    label: '22-Wheeler',
    subtitle: 'Mega Heavy Trailer',
    ratePerKm: 480,
    loadRatePerTonKm: 105,
    surcharge: 36000,
  },
];

function getTierForWheels(wheels: number): WheelerTier {
  return (
    WHEELER_TIERS.find((t) => wheels <= t.wheels) ||
    WHEELER_TIERS[WHEELER_TIERS.length - 1]
  );
}

function formatPkr(amount: number): string {
  return `PKR ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ChallansPage({ vehicles, drivers, onNotify, onNavigate }: ChallansPageProps) {
  const [challans, setChallans] = useState<Challan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'All' | ChallanStatus>('All');
  const [search, setSearch] = useState('');
  const [activeBill, setActiveBill] = useState<Challan | null>(null);

  // Live Challan Form State
  const [wheelCount, setWheelCount] = useState<number>(10);
  const [vehicleName, setVehicleName] = useState<string>('');
  const [driverName, setDriverName] = useState<string>('');
  const [consignor, setConsignor] = useState<string>('Lahore Central Dispatch');
  const [consignee, setConsignee] = useState<string>('Islamabad Trade Hub');
  const [startLocation, setStartLocation] = useState<string>('Lahore');
  const [destination, setDestination] = useState<string>('Islamabad');
  const [distanceKm, setDistanceKm] = useState<string>('375');
  const [loadTons, setLoadTons] = useState<string>('12');
  const [cargoDescription, setCargoDescription] = useState<string>('Commercial Goods & Pallets');
  const [issueDate, setIssueDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<ChallanStatus>('Pending');

  const loadChallans = async () => {
    setLoading(true);
    try {
      const list = await api.getChallans();
      setChallans(list);
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to load challan bills.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChallans();
  }, []);

  useEffect(() => {
    if (vehicles.length > 0 && !vehicleName) {
      setVehicleName(vehicles[0].vehicleName);
    }
    if (drivers.length > 0 && !driverName) {
      setDriverName(drivers[0].fullName);
    }
  }, [vehicles, drivers, vehicleName, driverName]);

  const handleVehicleChange = (selectedName: string) => {
    setVehicleName(selectedName);
    const wheelerMatch = selectedName.match(/(\d+)\s*wheeler/i);
    if (wheelerMatch) {
      const parsed = Number(wheelerMatch[1]);
      if (parsed >= 4) setWheelCount(parsed);
    }
    const v = vehicles.find((item) => item.vehicleName === selectedName);
    if (v) {
      if (v.driverName && v.driverName !== 'Unassigned') {
        setDriverName(v.driverName);
      }
      if (!wheelerMatch) {
        if (v.vehicleType === 'Car') setWheelCount(4);
        else if (v.vehicleType === 'Bus') setWheelCount(6);
        else if (v.vehicleType === 'Truck') setWheelCount(10);
      }
    }
  };

  // Live billing breakdown matching C++ Challan formula
  const preview = useMemo(() => {
    const tier = getTierForWheels(wheelCount);
    const dist = Math.max(0, Number(distanceKm) || 0);
    const load = Math.max(0, Number(loadTons) || 0);
    const distanceCharge = dist * tier.ratePerKm;
    const loadCharge = load * dist * tier.loadRatePerTonKm;
    const wheelerSurcharge = tier.surcharge;
    const totalAmount = distanceCharge + loadCharge + wheelerSurcharge;
    return {
      tier,
      dist,
      load,
      distanceCharge,
      loadCharge,
      wheelerSurcharge,
      totalAmount,
    };
  }, [wheelCount, distanceKm, loadTons]);

  const handleCreateChallan = async (e: FormEvent) => {
    e.preventDefault();
    const dist = Number(distanceKm);
    const load = Number(loadTons);
    if (!vehicleName.trim() || !startLocation.trim() || !destination.trim()) {
      onNotify('error', 'Vehicle, origin city, and destination city are required.');
      return;
    }
    if (!Number.isFinite(dist) || dist <= 0) {
      onNotify('error', 'Distance must be greater than 0 km.');
      return;
    }
    if (!Number.isFinite(load) || load <= 0) {
      onNotify('error', 'Load weight must be greater than 0 tons.');
      return;
    }

    setSaving(true);
    try {
      const created = await api.addChallan({
        issueDate,
        vehicleName: vehicleName.trim(),
        driverName: driverName || 'Unassigned',
        consignor: consignor.trim() || 'Central Dispatch',
        consignee: consignee.trim() || 'Receiver Terminal',
        startLocation: startLocation.trim(),
        destination: destination.trim(),
        cargoDescription: cargoDescription.trim() || 'Commercial Freight',
        wheelCount,
        distanceKm: dist,
        loadTons: load,
        status,
      });
      onNotify('success', `Challan ${created.challanNumber} created (${formatPkr(created.totalAmount)}).`);
      await loadChallans();
      setActiveBill(created);
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to generate challan bill.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePaid = async (ch: Challan) => {
    const nextStatus: ChallanStatus = ch.status === 'Paid' ? 'Pending' : 'Paid';
    try {
      const updated = await api.updateChallanStatus(ch.challanId, nextStatus);
      setChallans((prev) => prev.map((c) => (c.challanId === updated.challanId ? updated : c)));
      if (activeBill?.challanId === updated.challanId) {
        setActiveBill(updated);
      }
      onNotify('success', `Challan ${ch.challanNumber} marked as ${nextStatus}.`);
    } catch (err: any) {
      onNotify('error', err?.message || 'Unable to update challan status.');
    }
  };

  const handleDelete = async (ch: Challan) => {
    try {
      await api.deleteChallan(ch.challanId);
      setChallans((prev) => prev.filter((c) => c.challanId !== ch.challanId));
      if (activeBill?.challanId === ch.challanId) {
        setActiveBill(null);
      }
      onNotify('success', `Removed challan ${ch.challanNumber}.`);
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to delete challan.');
    }
  };

  const filteredChallans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return challans.filter((c) => {
      const matchStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchSearch =
        !q ||
        c.challanNumber.toLowerCase().includes(q) ||
        c.vehicleName.toLowerCase().includes(q) ||
        c.startLocation.toLowerCase().includes(q) ||
        c.destination.toLowerCase().includes(q) ||
        c.consignor.toLowerCase().includes(q) ||
        c.consignee.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [challans, statusFilter, search]);

  const summary = useMemo(() => {
    const totalBilled = challans
      .filter((c) => c.status !== 'Cancelled')
      .reduce((sum, c) => sum + c.totalAmount, 0);
    const paidAmount = challans
      .filter((c) => c.status === 'Paid')
      .reduce((sum, c) => sum + c.totalAmount, 0);
    const pendingAmount = challans
      .filter((c) => c.status === 'Pending')
      .reduce((sum, c) => sum + c.totalAmount, 0);
    return { totalBilled, paidAmount, pendingAmount };
  }, [challans]);

  const exportCsv = () => {
    const headers = [
      'Challan Number',
      'Issue Date',
      'Vehicle',
      'Wheelers',
      'Driver',
      'Origin',
      'Destination',
      'Distance (km)',
      'Load (Tons)',
      'Distance Charge (PKR)',
      'Load Charge (PKR)',
      'Wheeler Surcharge (PKR)',
      'Total Bill (PKR)',
      'Status',
    ];
    const rows = filteredChallans.map((c) => [
      c.challanNumber,
      c.issueDate,
      c.vehicleName,
      `${c.wheelCount}-Wheeler`,
      c.driverName,
      c.startLocation,
      c.destination,
      c.distanceKm.toFixed(2),
      c.loadTons.toFixed(2),
      c.distanceCharge.toFixed(2),
      c.loadCharge.toFixed(2),
      c.wheelerSurcharge.toFixed(2),
      c.totalAmount.toFixed(2),
      c.status,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tms_challans_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'Exported challan billing ledger to CSV.');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Top Back Bar & Billing Summary Cards */}
      <div className={`flex items-center justify-between gap-3 ${activeBill ? 'no-print' : ''}`}>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-indigo-600" />
          <span>Back to Dashboard</span>
        </button>
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 ${activeBill ? 'no-print' : ''}`}>
        <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
            <span>Total Challans Billed</span>
            <ReceiptText className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="font-display text-2xl font-extrabold text-indigo-950 tabular-nums">
            {formatPkr(summary.totalBilled)}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {challans.length} challan bills recorded in challans.txt
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
            <span>Settled / Paid Bills</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="font-display text-2xl font-extrabold text-emerald-950 tabular-nums">
            {formatPkr(summary.paidAmount)}
          </div>
          <div className="mt-1 text-xs text-emerald-700 tabular-nums">
            {challans.filter((c) => c.status === 'Paid').length} invoices paid
          </div>
        </div>

        <div className="rounded-xl border border-orange-200/80 bg-gradient-to-br from-orange-50/70 via-white to-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
            <span>Pending Collection</span>
            <CircleDollarSign className="h-4 w-4 text-orange-600" />
          </div>
          <div className="font-display text-2xl font-extrabold text-orange-950 tabular-nums">
            {formatPkr(summary.pendingAmount)}
          </div>
          <div className="mt-1 text-xs text-orange-700 tabular-nums">
            {challans.filter((c) => c.status === 'Pending').length} awaiting settlement
          </div>
        </div>
      </div>

      {/* Challan Calculator + Live Bill Preview */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start ${activeBill ? 'no-print' : ''}`}>
        {/* Left: Challan & Wheeler Input Form */}
        <form
          onSubmit={handleCreateChallan}
          className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
        >
          <div className="border-b border-slate-100 pb-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Create Transport Invoice & Challan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select wheeler car/truck size, route distance, and cargo load. More wheels apply higher axle and tonnage rates.
            </p>
          </div>

          {/* Wheeler Tier Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700">
                Select Wheeler Class (More Wheels = Higher Rate)
              </label>
              <span className="text-xs font-mono font-semibold text-indigo-700 tabular-nums">
                {preview.tier.label} · PKR {preview.tier.ratePerKm}/km
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {WHEELER_TIERS.map((tier) => {
                const active = wheelCount === tier.wheels;
                return (
                  <button
                    key={tier.wheels}
                    type="button"
                    onClick={() => setWheelCount(tier.wheels)}
                    className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 shadow-xs ring-1 ring-indigo-600/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`font-display text-sm font-bold ${active ? 'text-indigo-900' : 'text-slate-900'}`}>
                        {tier.label}
                      </span>
                      <Truck className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{tier.subtitle}</div>
                    <div className="mt-1.5 font-mono text-[11px] font-semibold text-cyan-800 tabular-nums">
                      PKR {tier.ratePerKm}/km · PKR {tier.loadRatePerTonKm}/t·km
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Vehicle *
              </label>
              <select
                required
                value={vehicleName}
                onChange={(e) => handleVehicleChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                <option value="">Select vehicle</option>
                {vehicles.map((v) => (
                  <option key={v.vehicleId} value={v.vehicleName}>
                    {v.vehicleName} ({v.registrationNumber})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned Driver
              </label>
              <select
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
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
                Origin City *
              </label>
              <input
                type="text"
                required
                value={startLocation}
                onChange={(e) => setStartLocation(e.target.value)}
                placeholder="Lahore"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Destination City *
              </label>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Karachi"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Distance (km) *
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                required
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Load Weight (Tons) *
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={loadTons}
                onChange={(e) => setLoadTons(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Consignor (Sender)
              </label>
              <input
                type="text"
                value={consignor}
                onChange={(e) => setConsignor(e.target.value)}
                placeholder="Lahore Central Dispatch"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Consignee (Receiver)
              </label>
              <input
                type="text"
                value={consignee}
                onChange={(e) => setConsignee(e.target.value)}
                placeholder="Islamabad Trade Hub"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cargo / Goods Description
              </label>
              <input
                type="text"
                value={cargoDescription}
                onChange={(e) => setCargoDescription(e.target.value)}
                placeholder="Industrial equipment, steel, produce..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Issue Date
                </label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono tabular-nums focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bill Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ChallanStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold focus:border-indigo-600 focus:outline-none"
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 px-5 py-2.5 text-xs font-semibold text-white shadow-sm disabled:opacity-60 cursor-pointer"
            >
              <ReceiptText className="h-4 w-4" />
              <span>{saving ? 'Generating Bill...' : 'Generate & Save Challan Bill'}</span>
            </button>
          </div>
        </form>

        {/* Right: Live Itemized Bill Preview */}
        <div className="lg:col-span-5 rounded-xl border border-indigo-200/80 bg-gradient-to-b from-indigo-50/50 via-white to-white p-6 shadow-xs space-y-5">
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <div className="text-xs font-semibold text-indigo-700">Live Freight Bill Preview</div>
              <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                {preview.tier.label} Challan Estimate
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {startLocation || 'Origin'} → {destination || 'Destination'} · {preview.dist} km · {preview.load} Tons
              </p>
            </div>
            <Scale className="h-5 w-5 text-cyan-600 shrink-0" />
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div>
                <div className="font-medium text-slate-800">Base Distance Fare</div>
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  {preview.dist} km × PKR {preview.tier.ratePerKm}/km ({preview.tier.label})
                </div>
              </div>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatPkr(preview.distanceCharge)}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div>
                <div className="font-medium text-slate-800">Cargo Load Weight Charge</div>
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  {preview.load} tons × {preview.dist} km × PKR {preview.tier.loadRatePerTonKm}/t·km
                </div>
              </div>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatPkr(preview.loadCharge)}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div>
                <div className="font-medium text-slate-800">Wheeler Heavy-Axle Fee</div>
                <div className="text-xs text-slate-500">
                  {preview.tier.label} road & axle allowance ({preview.tier.subtitle})
                </div>
              </div>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatPkr(preview.wheelerSurcharge)}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#0B132B] text-white p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-cyan-300 font-medium">Total Calculated Bill</div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Includes distance, load & {preview.tier.label} scaling
              </div>
            </div>
            <div className="font-display text-xl font-extrabold text-white font-mono tabular-nums">
              {formatPkr(preview.totalAmount)}
            </div>
          </div>

          {/* Wheeler Comparison Strip */}
          <div className="pt-2">
            <div className="text-xs font-semibold text-slate-700 mb-2">
              Cost Comparison by Wheeler Count (Same {preview.dist} km & {preview.load} Tons)
            </div>
            <div className="space-y-1.5">
              {WHEELER_TIERS.map((t) => {
                const simTotal =
                  preview.dist * t.ratePerKm +
                  preview.load * preview.dist * t.loadRatePerTonKm +
                  t.surcharge;
                const isSelected = t.wheels === wheelCount;
                return (
                  <div
                    key={t.wheels}
                    className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-xs tabular-nums ${
                      isSelected
                        ? 'bg-indigo-100/80 font-semibold text-indigo-950'
                        : 'text-slate-600'
                    }`}
                  >
                    <span>{t.label}</span>
                    <span className="font-mono">{formatPkr(simTotal)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Saved Challan Bills Table */}
      <div className={`rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs ${activeBill ? 'no-print' : ''}`}>
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search challan #, city, vehicle, consignee..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(['All', 'Pending', 'Paid', 'Cancelled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5">Challan #</th>
                <th className="py-3.5 px-4">Vehicle & Wheelers</th>
                <th className="py-3.5 px-4">Route</th>
                <th className="py-3.5 px-4">Consignor → Consignee</th>
                <th className="py-3.5 px-4 text-right">Distance & Load</th>
                <th className="py-3.5 px-4 text-right">Total Bill (PKR)</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    Loading challan invoices...
                  </td>
                </tr>
              ) : filteredChallans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No challan bills match your filter.
                  </td>
                </tr>
              ) : (
                filteredChallans.map((c) => (
                  <tr key={c.challanId} className="hover:bg-slate-50/75 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-mono text-xs font-bold text-indigo-700">
                        {c.challanNumber}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {c.issueDate}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{c.vehicleName}</div>
                      <div className="text-xs text-cyan-700 font-medium">
                        {c.wheelCount}-Wheeler · {c.driverName}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {c.startLocation} → {c.destination}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <div className="font-medium text-slate-800">{c.consignor}</div>
                      <div>To: {c.consignee}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      <div>{c.distanceKm.toFixed(1)} km</div>
                      <div className="text-slate-500">{c.loadTons.toFixed(1)} Tons</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-bold text-slate-900 tabular-nums">
                      {formatPkr(c.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusTag status={c.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveBill(c)}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 transition-colors cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Bill</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePaid(c)}
                          className="rounded-md px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 border border-slate-200 transition-colors cursor-pointer"
                          title={c.status === 'Paid' ? 'Mark Pending' : 'Mark Paid'}
                        >
                          {c.status === 'Paid' ? 'Unpay' : 'Mark Paid'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                          title="Delete Challan"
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

      {/* Official Printable Challan & Invoice Bill Modal */}
      {activeBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-8 print:my-0 print:shadow-none print:border-0">
            {/* Modal Controls (hidden on print) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-3.5 bg-slate-50 no-print">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <ReceiptText className="h-4 w-4 text-indigo-600" />
                <span>Official Freight Challan & Tax Bill · {activeBill.challanNumber}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveBill(null);
                    onNavigate('dashboard');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Back to Dashboard</span>
                </button>
                {activeBill.status !== 'Paid' && (
                  <button
                    type="button"
                    onClick={() => handleTogglePaid(activeBill)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Mark Paid</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save PDF Bill</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveBill(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  aria-label="Close bill preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Printable Invoice Body */}
            <div className="p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 pb-6">
                <div>
                  <div className="font-display text-xl font-extrabold text-[#0B132B]">
                    Transport Management System
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Lahore · Islamabad · Peshawar · Multan · Karachi
                  </div>
                  <div className="text-xs text-slate-500">
                    Central Dispatch & Freight Billing Division
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <div className="font-display text-lg font-bold text-indigo-700">
                    INVOICE / CHALLAN
                  </div>
                  <div className="font-mono text-sm font-bold text-slate-900 mt-0.5">
                    {activeBill.challanNumber}
                  </div>
                  <div className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                    Issued: {activeBill.issueDate}
                  </div>
                  <div className="mt-2">
                    <StatusTag status={activeBill.status} />
                  </div>
                </div>
              </div>

              {/* Parties & Dispatch Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-500">CONSIGNOR / SENDER</div>
                  <div className="text-sm font-bold text-slate-900">{activeBill.consignor}</div>
                  <div className="text-slate-600">Origin: {activeBill.startLocation}</div>
                </div>
                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-500">CONSIGNEE / RECEIVER</div>
                  <div className="text-sm font-bold text-slate-900">{activeBill.consignee}</div>
                  <div className="text-slate-600">Destination: {activeBill.destination}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
                <div>
                  <div className="text-slate-500">Vehicle</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{activeBill.vehicleName}</div>
                </div>
                <div>
                  <div className="text-slate-500">Wheeler Class</div>
                  <div className="font-semibold text-indigo-700 mt-0.5">
                    {activeBill.wheelCount}-Wheeler
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Driver</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{activeBill.driverName}</div>
                </div>
                <div>
                  <div className="text-slate-500">Cargo</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {activeBill.cargoDescription}
                  </div>
                </div>
              </div>

              {/* Itemized Cost Table */}
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                      <th className="py-3 px-4">Billing Component</th>
                      <th className="py-3 px-4">Rate & Basis</th>
                      <th className="py-3 px-4 text-right">Amount (PKR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        Distance Freight Fare
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">
                        {activeBill.distanceKm.toFixed(1)} km × PKR {activeBill.ratePerKm.toFixed(2)}/km
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatPkr(activeBill.distanceCharge)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        Cargo Load Weight Charge
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">
                        {activeBill.loadTons.toFixed(2)} tons × {activeBill.distanceKm.toFixed(1)} km × PKR {activeBill.loadRatePerTonKm.toFixed(2)}/t·km
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatPkr(activeBill.loadCharge)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        Wheeler Heavy-Axle Surcharge
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {activeBill.wheelCount}-Wheeler corridor & axle permit fee
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatPkr(activeBill.wheelerSurcharge)}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#0B132B] text-white">
                      <td colSpan={2} className="py-3.5 px-4 font-display text-sm font-bold">
                        Grand Total Payable
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-base font-extrabold tabular-nums">
                        {formatPkr(activeBill.totalAmount)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 text-xs text-slate-500">
                <div>Authorized Billing Officer: Tariq Salam</div>
                <div className="flex items-center gap-3 no-print">
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download CSV Ledger</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveBill(null)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Back to Challan Page</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
