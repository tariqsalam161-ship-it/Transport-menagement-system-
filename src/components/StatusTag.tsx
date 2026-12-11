import { AlertTriangle, CheckCircle2, Clock, Navigation, XCircle } from 'lucide-react';

interface StatusTagProps {
  status: string;
}

export function StatusTag({ status }: StatusTagProps) {
  switch (status) {
    case 'Available':
    case 'Completed':
    case 'Paid':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{status}</span>
        </span>
      );
    case 'In Use':
    case 'In Progress':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 border border-indigo-200/80 whitespace-nowrap">
          <Navigation className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
          <span>{status}</span>
        </span>
      );
    case 'Scheduled':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-cyan-50 px-2 py-1 text-xs font-medium text-cyan-800 border border-cyan-200/80 whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 shrink-0 text-cyan-600" />
          <span>{status}</span>
        </span>
      );
    case 'Under Maintenance':
    case 'Pending':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-orange-50 px-2 py-1 text-xs font-medium text-orange-800 border border-orange-200/80 whitespace-nowrap">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-orange-600" />
          <span>{status}</span>
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700 border border-red-200/80 whitespace-nowrap">
          <XCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
          <span>{status}</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 border border-slate-200 whitespace-nowrap">
          {status}
        </span>
      );
  }
}
