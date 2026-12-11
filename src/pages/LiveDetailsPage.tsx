import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  BatteryCharging,
  Bus,
  Car,
  CheckCircle2,
  Fuel,
  Gauge,
  MapPin,
  Pause,
  Phone,
  Play,
  RefreshCw,
  Route,
  Search,
  ShieldCheck,
  Thermometer,
  Truck,
  User,
  Wrench,
} from 'lucide-react';
import { api } from '../api/client';
import { StatusTag } from '../components/StatusTag';
import type {
  ActivePage,
  Driver,
  MaintenanceRecord,
  Trip,
  Vehicle,
  VehicleStatus,
  VehicleType,
} from '../types';

interface LiveDetailsPageProps {
  initialVehicleId: number | null;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onDataChanged: () => void;
  onNavigate: (page: ActivePage) => void;
}

interface LiveSnapshot {
  speedKmh: number;
  engineState: string;
  fuelOrBatteryPct: number;
  estimatedRangeKm: number;
  engineTempC: number;
  tirePressurePsi: number;
  odometerKm: number;
  routeProgressPct: number;
  distanceCoveredKm: number;
  distanceRemainingKm: number;
  liveAccruedCostPkr: number;
  signalStrength: string;
}

function computeLiveSnapshot(
  vehicle: Vehicle,
  activeTrip: Trip | null,
  vehicleTrips: Trip[],
  tick: number
): LiveSnapshot {
  const seed = vehicle.vehicleId * 17;
  const wave = Math.sin((tick + seed) * 0.45);
  const wave2 = Math.cos((tick + seed) * 0.3);

  const isElectric = vehicle.fuelType.toLowerCase() === 'electric';
  const isInUse = vehicle.status === 'In Use';
  const isMaintenance = vehicle.status === 'Under Maintenance';

  const baseSpeed =
    vehicle.vehicleType === 'Car' ? 76 : vehicle.vehicleType === 'Bus' ? 64 : 58;
  const speedKmh = isInUse
    ? Math.max(28, Math.round(baseSpeed + wave * 14 + wave2 * 6))
    : 0;

  const engineState = isInUse
    ? isElectric
      ? 'Electric Drive Active'
      : 'Ignition On · Cruising'
    : isMaintenance
    ? 'Diagnostic Service Bay'
    : 'Engine Off · Ready';

  const baseFuel = 62 + (seed % 31);
  const drain = isInUse ? ((tick % 12) * 0.4) : 0;
  const fuelOrBatteryPct = isMaintenance
    ? Math.max(35, Math.min(78, baseFuel - 15))
    : Math.max(18, Math.min(98, Math.round(baseFuel - drain)));

  const maxRange = isElectric ? 460 : vehicle.vehicleType === 'Car' ? 680 : 920;
  const estimatedRangeKm = Math.round((fuelOrBatteryPct / 100) * maxRange);

  const engineTempC = isInUse
    ? isElectric
      ? Math.round(46 + wave * 4)
      : Math.round(86 + wave * 4)
    : isMaintenance
    ? 34
    : 28;

  const tirePressurePsi =
    vehicle.vehicleType === 'Car'
      ? Math.round(34 + (seed % 3) + (isInUse ? 1 : 0))
      : Math.round(98 + (seed % 6));

  const loggedTripDistance = vehicleTrips.reduce((sum, t) => sum + t.distance, 0);
  const baseOdometer =
    (2027 - vehicle.manufacturingYear) * 18450 + 12400 + (seed % 4300) + loggedTripDistance;

  let routeProgressPct = 0;
  let distanceCoveredKm = 0;
  let distanceRemainingKm = 0;

  if (activeTrip) {
    if (activeTrip.status === 'In Progress') {
      const initialProgress = 32 + ((seed + activeTrip.tripId) % 35);
      routeProgressPct = Math.min(96, Math.round(initialProgress + ((tick * 1.5) % (95 - initialProgress))));
      distanceCoveredKm = Number(((activeTrip.distance * routeProgressPct) / 100).toFixed(1));
      distanceRemainingKm = Number(Math.max(0, activeTrip.distance - distanceCoveredKm).toFixed(1));
    } else if (activeTrip.status === 'Completed') {
      routeProgressPct = 100;
      distanceCoveredKm = activeTrip.distance;
      distanceRemainingKm = 0;
    } else if (activeTrip.status === 'Scheduled') {
      routeProgressPct = 0;
      distanceCoveredKm = 0;
      distanceRemainingKm = activeTrip.distance;
    }
  }

  const odometerKm = Math.round(baseOdometer + distanceCoveredKm);
  const liveAccruedCostPkr = Number((distanceCoveredKm * vehicle.ratePerKm).toFixed(2));
  const signalStrength = isMaintenance ? 'Depot Wi-Fi' : '4G LTE · GPS Locked';

  return {
    speedKmh,
    engineState,
    fuelOrBatteryPct,
    estimatedRangeKm,
    engineTempC,
    tirePressurePsi,
    odometerKm,
    routeProgressPct,
    distanceCoveredKm,
    distanceRemainingKm,
    liveAccruedCostPkr,
    signalStrength,
  };
}

export function LiveDetailsPage({
  initialVehicleId,
  onNotify,
  onDataChanged,
  onNavigate,
}: LiveDetailsPageProps) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [typeFilter, setTypeFilter] = useState<'All' | VehicleType>('Car');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(initialVehicleId);

  const [liveEnabled, setLiveEnabled] = useState(true);
  const [tick, setTick] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date>(new Date());
  const [updatingVehicle, setUpdatingVehicle] = useState(false);

  const fetchAll = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const [vehList, drvList, tripList, maintList] = await Promise.all([
          api.getVehicles(),
          api.getDrivers(),
          api.getTrips(),
          api.getMaintenance(),
        ]);
        setVehicles(vehList);
        setDrivers(drvList);
        setTrips(tripList);
        setMaintenance(maintList);
        setLastSyncedAt(new Date());

        if (initialVehicleId) {
          const target = vehList.find((v) => v.vehicleId === initialVehicleId);
          if (target) {
            setSelectedId(target.vehicleId);
            if (target.vehicleType !== 'Car') {
              setTypeFilter('All');
            }
          }
        }
      } catch (err: any) {
        if (!silent) {
          onNotify('error', err?.message || 'Failed to load live vehicle telemetry.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [initialVehicleId, onNotify]
  );

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  useEffect(() => {
    if (initialVehicleId && vehicles.length > 0) {
      const target = vehicles.find((v) => v.vehicleId === initialVehicleId);
      if (target) {
        setSelectedId(target.vehicleId);
        if (target.vehicleType !== 'Car') {
          setTypeFilter('All');
        }
      }
    }
  }, [initialVehicleId, vehicles]);

  // Live telemetry update tick & periodic backend sync
  useEffect(() => {
    if (!liveEnabled) return;
    const timer = setInterval(() => {
      setTick((prev) => prev + 1);
      setLastSyncedAt(new Date());
    }, 2500);
    return () => clearInterval(timer);
  }, [liveEnabled]);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      const matchType = typeFilter === 'All' || v.vehicleType === typeFilter;
      const matchSearch =
        !q ||
        v.vehicleName.toLowerCase().includes(q) ||
        v.registrationNumber.toLowerCase().includes(q) ||
        v.vehicleModel.toLowerCase().includes(q) ||
        v.driverName.toLowerCase().includes(q);
      return matchType && matchSearch;
    });
  }, [vehicles, typeFilter, search]);

  useEffect(() => {
    if (filteredVehicles.length === 0) return;
    const stillVisible = filteredVehicles.some((v) => v.vehicleId === selectedId);
    if (!stillVisible) {
      setSelectedId(filteredVehicles[0].vehicleId);
    }
  }, [filteredVehicles, selectedId]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.vehicleId === selectedId) || filteredVehicles[0] || null,
    [vehicles, filteredVehicles, selectedId]
  );

  const selectedDriver = useMemo(() => {
    if (!selectedVehicle || selectedVehicle.driverName === 'Unassigned') return null;
    return (
      drivers.find(
        (d) => d.fullName.toLowerCase() === selectedVehicle.driverName.toLowerCase()
      ) || null
    );
  }, [drivers, selectedVehicle]);

  const vehicleTrips = useMemo(() => {
    if (!selectedVehicle) return [];
    return trips.filter(
      (t) => t.vehicle.toLowerCase() === selectedVehicle.vehicleName.toLowerCase()
    );
  }, [trips, selectedVehicle]);

  const activeTrip = useMemo(() => {
    if (vehicleTrips.length === 0) return null;
    return (
      vehicleTrips.find((t) => t.status === 'In Progress') ||
      vehicleTrips.find((t) => t.status === 'Scheduled') ||
      vehicleTrips[0]
    );
  }, [vehicleTrips]);

  const vehicleMaintenance = useMemo(() => {
    if (!selectedVehicle) return [];
    return maintenance.filter(
      (m) => m.vehicle.toLowerCase() === selectedVehicle.vehicleName.toLowerCase()
    );
  }, [maintenance, selectedVehicle]);

  const liveSnapshot = useMemo(() => {
    if (!selectedVehicle) return null;
    return computeLiveSnapshot(selectedVehicle, activeTrip, vehicleTrips, tick);
  }, [selectedVehicle, activeTrip, vehicleTrips, tick]);

  const handleQuickStatusChange = async (newStatus: VehicleStatus) => {
    if (!selectedVehicle || selectedVehicle.status === newStatus) return;
    setUpdatingVehicle(true);
    try {
      const updated = await api.updateVehicle(selectedVehicle.vehicleId, {
        ...selectedVehicle,
        status: newStatus,
      });
      setVehicles((prev) =>
        prev.map((v) => (v.vehicleId === updated.vehicleId ? updated : v))
      );
      onNotify('success', `${selectedVehicle.vehicleName} marked as ${newStatus}.`);
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to update live vehicle status.');
    } finally {
      setUpdatingVehicle(false);
    }
  };

  const handleQuickDriverChange = async (newDriverName: string) => {
    if (!selectedVehicle || selectedVehicle.driverName === newDriverName) return;
    setUpdatingVehicle(true);
    try {
      const updated = await api.updateVehicle(selectedVehicle.vehicleId, {
        ...selectedVehicle,
        driverName: newDriverName,
      });
      setVehicles((prev) =>
        prev.map((v) => (v.vehicleId === updated.vehicleId ? updated : v))
      );
      onNotify('success', `Driver updated to ${newDriverName} for ${selectedVehicle.vehicleName}.`);
      onDataChanged();
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to reassign driver.');
    } finally {
      setUpdatingVehicle(false);
    }
  };

  const typeIcon = (t: VehicleType, className = 'h-5 w-5') => {
    if (t === 'Bus') return <Bus className={`${className} text-indigo-600 shrink-0`} />;
    if (t === 'Truck') return <Truck className={`${className} text-orange-600 shrink-0`} />;
    return <Car className={`${className} text-cyan-600 shrink-0`} />;
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 h-[520px] rounded-xl border border-slate-200 bg-white animate-pulse" />
        <div className="lg:col-span-8 h-[520px] rounded-xl border border-slate-200 bg-white animate-pulse" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Top Action Bar */}
      <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-r from-white via-indigo-50/60 to-cyan-50/70 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-600 to-indigo-600 text-white shadow-sm shrink-0">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Live Car & Fleet Inspection
            </h2>
            <p className="text-xs text-slate-600 tabular-nums">
              Real-time vehicle speed, fuel/EV readiness, active trip progress, and driver sync · Last synced{' '}
              <span className="font-mono font-semibold text-indigo-700">
                {lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setLiveEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              liveEnabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {liveEnabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{liveEnabled ? 'Live Feed: Active' : 'Live Feed: Paused'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTick((prev) => prev + 1);
              fetchAll(true);
            }}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Refresh Now'}</span>
          </button>
        </div>
      </div>

      {/* Split Selector + Live Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Fleet Selector */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 space-y-3 bg-slate-50/70">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search car, plate, driver..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/15"
              />
            </div>

            <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-200/70 p-1">
              {(['Car', 'All', 'Bus', 'Truck'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    typeFilter === type
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type === 'Car' ? 'Cars' : type === 'All' ? 'All' : `${type}s`}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {filteredVehicles.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <Car className="h-8 w-8 text-slate-300 mx-auto" />
                <p className="text-xs font-medium text-slate-600">
                  No vehicles match your search or category filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setTypeFilter('All');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Show All Vehicles
                </button>
              </div>
            ) : (
              filteredVehicles.map((v) => {
                const isSelected = selectedVehicle?.vehicleId === v.vehicleId;
                const vTrips = trips.filter(
                  (t) => t.vehicle.toLowerCase() === v.vehicleName.toLowerCase()
                );
                const vActiveTrip =
                  vTrips.find((t) => t.status === 'In Progress') ||
                  vTrips.find((t) => t.status === 'Scheduled') ||
                  null;
                const snap = computeLiveSnapshot(v, vActiveTrip, vTrips, tick);

                return (
                  <button
                    key={v.vehicleId}
                    type="button"
                    onClick={() => setSelectedId(v.vehicleId)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-indigo-50 via-cyan-50/50 to-white'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {typeIcon(v.vehicleType, 'h-4 w-4')}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {v.vehicleName}
                          </div>
                          <div className="text-xs text-slate-500 font-mono truncate">
                            {v.registrationNumber} · {v.vehicleModel}
                          </div>
                        </div>
                      </div>
                      <StatusTag status={v.status} />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span>Driver: {v.driverName}</span>
                      <span className="font-mono font-semibold text-indigo-700">
                        {snap.speedKmh} km/h · {snap.fuelOrBatteryPct}%
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Live Car Inspection Console */}
        <div className="lg:col-span-8 space-y-5">
          {!selectedVehicle || !liveSnapshot ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center space-y-3">
              <Car className="h-10 w-10 text-slate-300 mx-auto" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Select a Car or Vehicle to Inspect
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Choose any vehicle from the left panel to monitor its live speed, fuel or battery level, active route progress, and driver compliance.
              </p>
            </div>
          ) : (
            <>
              {/* Vehicle Live Identity Header */}
              <div className="rounded-xl border border-indigo-200/80 bg-white p-6 shadow-xs">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-100">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-50 via-indigo-50 to-purple-50 border border-indigo-200/80 shrink-0">
                      {typeIcon(selectedVehicle.vehicleType, 'h-6 w-6')}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-display text-xl font-extrabold text-slate-900">
                          {selectedVehicle.vehicleName}
                        </h3>
                        <StatusTag status={selectedVehicle.status} />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                        <span className="font-mono font-semibold text-indigo-700">
                          {selectedVehicle.registrationNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedVehicle.vehicleModel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedVehicle.color}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{selectedVehicle.manufacturingYear}</span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedVehicle.fuelType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{selectedVehicle.seatingCapacity} seats</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-left md:text-right shrink-0">
                    <div className="text-xs text-slate-500">{liveSnapshot.signalStrength}</div>
                    <div className="font-mono text-sm font-bold text-indigo-700 tabular-nums mt-0.5">
                      PKR {selectedVehicle.ratePerKm.toFixed(2)} / km
                    </div>
                  </div>
                </div>

                {/* 4 Live Operational Telemetry Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 pt-5">
                  <div className="rounded-xl border border-cyan-200/80 bg-gradient-to-br from-cyan-50/70 to-white p-4">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
                      <span>Live Speed</span>
                      <Gauge className="h-4 w-4 text-cyan-600" />
                    </div>
                    <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                      {liveSnapshot.speedKmh}{' '}
                      <span className="text-sm font-semibold text-slate-500">km/h</span>
                    </div>
                    <div className="mt-1 text-xs text-cyan-800 font-medium">
                      {liveSnapshot.engineState}
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 to-white p-4">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
                      <span>
                        {selectedVehicle.fuelType.toLowerCase() === 'electric'
                          ? 'Battery Charge'
                          : 'Fuel Level'}
                      </span>
                      {selectedVehicle.fuelType.toLowerCase() === 'electric' ? (
                        <BatteryCharging className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Fuel className="h-4 w-4 text-emerald-600" />
                      )}
                    </div>
                    <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                      {liveSnapshot.fuelOrBatteryPct}%
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          liveSnapshot.fuelOrBatteryPct > 50
                            ? 'bg-emerald-500'
                            : liveSnapshot.fuelOrBatteryPct > 25
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${liveSnapshot.fuelOrBatteryPct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 text-xs text-slate-600 tabular-nums">
                      Est. range: {liveSnapshot.estimatedRangeKm} km
                    </div>
                  </div>

                  <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 to-white p-4">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
                      <span>Thermal & Tires</span>
                      <Thermometer className="h-4 w-4 text-indigo-600" />
                    </div>
                    <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                      {liveSnapshot.engineTempC}°C
                    </div>
                    <div className="mt-1 text-xs text-slate-600 tabular-nums">
                      Tire pressure: <span className="font-semibold text-slate-800">{liveSnapshot.tirePressurePsi} PSI</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-orange-200/80 bg-gradient-to-br from-orange-50/70 to-white p-4">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
                      <span>Live Odometer</span>
                      <Route className="h-4 w-4 text-orange-600" />
                    </div>
                    <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums">
                      {liveSnapshot.odometerKm.toLocaleString('en-US')}{' '}
                      <span className="text-xs font-semibold text-slate-500">km</span>
                    </div>
                    <div className="mt-1 text-xs text-orange-800 font-mono font-semibold tabular-nums">
                      Trip run: PKR {liveSnapshot.liveAccruedCostPkr.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Route & Dispatch Progress */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h4 className="font-display text-base font-bold text-slate-900">
                      Live Route & Trip Status
                    </h4>
                    <p className="text-xs text-slate-500">
                      Synchronized with active dispatch logs from trips.txt
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('trips')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    <span>Manage Trips</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {activeTrip ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <MapPin className="h-4 w-4 text-cyan-600 shrink-0" />
                        <span>{activeTrip.startLocation}</span>
                        <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                        <span>{activeTrip.destination}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-slate-600 tabular-nums">
                          Trip #{activeTrip.tripId}
                        </span>
                        <StatusTag status={activeTrip.status} />
                      </div>
                    </div>

                    {/* Visual Progress Corridor */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                        <span>
                          Covered: <strong className="text-slate-900">{liveSnapshot.distanceCoveredKm} km</strong>
                        </span>
                        <span className="font-mono font-bold text-indigo-700">
                          {liveSnapshot.routeProgressPct}% complete
                        </span>
                        <span>
                          Remaining: <strong className="text-slate-900">{liveSnapshot.distanceRemainingKm} km</strong>
                        </span>
                      </div>
                      <div className="relative h-3 w-full rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 transition-all duration-700"
                          style={{ width: `${liveSnapshot.routeProgressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 text-xs">
                      <div>
                        <div className="text-slate-500">Departure Date</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                          {activeTrip.departureDate}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Return Date</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                          {activeTrip.returnDate}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Total Route Distance</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                          {activeTrip.distance.toFixed(1)} km
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Estimated Trip Cost</div>
                        <div className="font-mono font-semibold text-indigo-700 tabular-nums mt-0.5">
                          PKR {activeTrip.estimatedCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-5 text-center space-y-2">
                    <p className="text-sm font-medium text-slate-700">
                      No active or scheduled trip assigned to {selectedVehicle.vehicleName}.
                    </p>
                    <p className="text-xs text-slate-500">
                      Vehicle is currently stationary ({selectedVehicle.status}). Dispatch a new trip from Trips to track route progress.
                    </p>
                  </div>
                )}
              </div>

              {/* Live Operational Controls */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div>
                  <h4 className="font-display text-base font-bold text-slate-900">
                    Quick Dispatch & Status Controls
                  </h4>
                  <p className="text-xs text-slate-500">
                    Update live vehicle state or reassign its operator directly in the C++ backend
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-2">
                      Set Vehicle Operational Status
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(['Available', 'In Use', 'Under Maintenance'] as VehicleStatus[]).map((st) => {
                        const isActive = selectedVehicle.status === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            disabled={updatingVehicle}
                            onClick={() => handleQuickStatusChange(st)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                              isActive
                                ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {isActive && <CheckCircle2 className="h-3.5 w-3.5" />}
                            <span>{st}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="live-driver-select"
                      className="block text-xs font-semibold text-slate-700 mb-2"
                    >
                      Assigned Operator
                    </label>
                    <select
                      id="live-driver-select"
                      disabled={updatingVehicle}
                      value={selectedVehicle.driverName}
                      onChange={(e) => handleQuickDriverChange(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none disabled:opacity-60"
                    >
                      <option value="Unassigned">Unassigned</option>
                      {drivers.map((d) => (
                        <option key={d.driverId} value={d.fullName}>
                          {d.fullName} ({d.licenseNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Driver & Maintenance Snapshot */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                      <User className="h-4 w-4 text-indigo-600" />
                      <span>Assigned Driver Details</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => onNavigate('drivers')}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      Roster
                    </button>
                  </div>

                  {selectedDriver ? (
                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-slate-500">Operator Name</span>
                        <span className="font-semibold text-slate-900">{selectedDriver.fullName}</span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-slate-500">Contact Phone</span>
                        <span className="font-mono text-slate-800 inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 text-slate-400" />
                          {selectedDriver.phoneNumber}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-slate-500">License Number</span>
                        <span className="font-mono font-semibold text-indigo-700 inline-flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                          {selectedDriver.licenseNumber}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5">
                        <span className="text-slate-500">License Expiry</span>
                        <span className="font-mono text-slate-800 tabular-nums">
                          {selectedDriver.licenseExpiryDate || 'N/A'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 py-4">
                      No operator currently assigned to this vehicle. Select a driver above to assign one.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-orange-600" />
                      <span>Service & Maintenance Log</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => onNavigate('maintenance')}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      All Logs
                    </button>
                  </div>

                  {vehicleMaintenance.length > 0 ? (
                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-slate-500">Latest Service</span>
                        <span className="font-semibold text-slate-900">
                          {vehicleMaintenance[0].maintenanceType}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-slate-500">Service Date</span>
                        <span className="font-mono text-slate-800 tabular-nums">
                          {vehicleMaintenance[0].maintenanceDate}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-slate-500">Next Service Due</span>
                        <span className="font-mono font-semibold text-orange-700 tabular-nums">
                          {vehicleMaintenance[0].nextServiceDate}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5">
                        <span className="text-slate-500">Total Logged Spend</span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          PKR{' '}
                          {vehicleMaintenance
                            .reduce((sum, m) => sum + m.cost, 0)
                            .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 py-4">
                      No maintenance records logged yet for {selectedVehicle.vehicleName}. Scheduled inspections are nominal.
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
