import { useState } from 'react';
import { Bus, Car, Truck } from 'lucide-react';

interface AvailabilityChartProps {
  available: number;
  inUse: number;
  maintenance: number;
}

export function AvailabilityDonutChart({ available, inUse, maintenance }: AvailabilityChartProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const total = available + inUse + maintenance;

  const segments = [
    { label: 'Available', value: available, color: '#0891B2', trackClass: 'bg-cyan-600' },
    { label: 'In Use', value: inUse, color: '#4F46E5', trackClass: 'bg-indigo-600' },
    { label: 'Under Maintenance', value: maintenance, color: '#EA580C', trackClass: 'bg-orange-600' },
  ];

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  const activeSegment = segments.find((s) => s.label === hovered);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-44 w-44 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="18"
          />
          {total > 0 &&
            segments.map((seg) => {
              if (seg.value === 0) return null;
              const fraction = seg.value / total;
              const dashLength = fraction * circumference;
              const dashOffset = -cumulative * circumference;
              cumulative += fraction;
              const isHighlighted = hovered === seg.label;

              return (
                <circle
                  key={seg.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHighlighted ? 22 : 18}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHovered(seg.label)}
                  onMouseLeave={() => setHovered(null)}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-2xl font-bold text-slate-900 tabular-nums">
            {activeSegment ? activeSegment.value : total}
          </span>
          <span className="text-xs font-medium text-slate-500 max-w-[90px] truncate">
            {activeSegment ? activeSegment.label : 'Total Fleet'}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-3">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHovered(seg.label)}
              onMouseLeave={() => setHovered(null)}
              className={`flex items-center justify-between rounded-lg px-3 py-2 transition-colors cursor-default ${
                hovered === seg.label ? 'bg-slate-50' : ''
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className={`h-2.5 w-2.5 rounded-sm ${seg.trackClass}`} />
                <span className="text-sm font-medium text-slate-700">{seg.label}</span>
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="text-sm font-semibold text-slate-900">{seg.value}</span>
                <span className="text-xs text-slate-500 w-9 text-right">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface MonthlyTripsChartProps {
  data: Array<{ month: string; count: number }>;
}

export function MonthlyTripsBarChart({ data }: MonthlyTripsChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.count));

  const formatMonth = (ym: string) => {
    const [y, m] = ym.split('-');
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const idx = Number(m) - 1;
    return names[idx] ? `${names[idx]} '${y.slice(2)}` : ym;
  };

  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-slate-500">
        No trip history recorded yet.
      </div>
    );
  }

  return (
    <div className="pt-4">
      <div className="flex items-end justify-between gap-3 h-44 border-b border-slate-200 pb-2 px-1">
        {data.map((item) => {
          const heightPct = Math.max(10, Math.round((item.count / maxVal) * 100));
          const active = hoveredMonth === item.month;
          return (
            <div
              key={item.month}
              className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
              onMouseEnter={() => setHoveredMonth(item.month)}
              onMouseLeave={() => setHoveredMonth(null)}
            >
              <span
                className={`mb-1.5 text-xs font-semibold tabular-nums transition-opacity ${
                  active ? 'text-indigo-700 opacity-100' : 'text-slate-600 opacity-85'
                }`}
              >
                {item.count}
              </span>
              <div className="w-full max-w-[44px] flex items-end justify-center h-[120px]">
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full rounded-t-md transition-all duration-200 ${
                    active
                      ? 'bg-gradient-to-t from-indigo-700 to-cyan-500'
                      : 'bg-gradient-to-t from-indigo-600 to-indigo-400'
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3 pt-2 px-1">
        {data.map((item) => (
          <div key={item.month} className="flex-1 text-center text-xs text-slate-500 tabular-nums truncate">
            {formatMonth(item.month)}
          </div>
        ))}
      </div>
    </div>
  );
}

interface CategoriesChartProps {
  categories: { Car: number; Bus: number; Truck: number };
}

export function VehicleCategoriesChart({ categories }: CategoriesChartProps) {
  const total = categories.Car + categories.Bus + categories.Truck;
  const rows = [
    {
      label: 'Passenger Cars',
      sublabel: 'Light Executive & EV',
      count: categories.Car,
      barColor: 'bg-cyan-600',
      icon: Car,
      iconColor: 'text-cyan-700 bg-cyan-50',
    },
    {
      label: 'Transit Buses',
      sublabel: 'Shuttle & Intercity',
      count: categories.Bus,
      barColor: 'bg-indigo-600',
      icon: Bus,
      iconColor: 'text-indigo-700 bg-indigo-50',
    },
    {
      label: 'Freight Trucks',
      sublabel: 'Heavy Payload Haulers',
      count: categories.Truck,
      barColor: 'bg-orange-600',
      icon: Truck,
      iconColor: 'text-orange-700 bg-orange-50',
    },
  ];

  return (
    <div className="space-y-4">
      {rows.map((row) => {
        const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
        const Icon = row.icon;
        return (
          <div key={row.label} className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${row.iconColor}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-slate-900">{row.label}</div>
                  <div className="text-xs text-slate-500">{row.sublabel}</div>
                </div>
              </div>
              <div className="text-right tabular-nums">
                <span className="text-sm font-semibold text-slate-900">{row.count}</span>
                <span className="ml-2 text-xs text-slate-500">({pct}%)</span>
              </div>
            </div>
            <div className="h-2 w-full rounded-sm bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-sm transition-all duration-300 ${row.barColor}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
