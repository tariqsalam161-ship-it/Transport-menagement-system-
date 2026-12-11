import type {
  AdminProfile,
  Challan,
  ChallanStatus,
  DashboardData,
  Driver,
  MaintenanceRecord,
  ReportsData,
  Trip,
  Vehicle,
} from '../types';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (memoryToken) {
    headers['Authorization'] = `Bearer ${memoryToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const body = await res.json().catch(() => ({ ok: false, error: 'Invalid server response' }));
  if (!res.ok || !body.ok) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return body.data as T;
}

export const api = {
  login: (username: string, password: string, rememberMe: boolean) =>
    request<{ token: string; admin: AdminProfile }>('/api/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, rememberMe }),
    }),

  checkSession: () => request<AdminProfile>('/api/session'),

  logout: () =>
    request<void>('/api/logout', {
      method: 'POST',
    }),

  getDashboard: () => request<DashboardData>('/api/dashboard'),

  getVehicles: (params?: { search?: string; type?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.type && params.type !== 'All') qs.set('type', params.type);
    if (params?.status && params.status !== 'All') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Vehicle[]>(`/api/vehicles${suffix}`);
  },

  addVehicle: (payload: Partial<Vehicle>) =>
    request<Vehicle>('/api/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateVehicle: (id: number, payload: Partial<Vehicle>) =>
    request<Vehicle>(`/api/vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteVehicle: (id: number) =>
    request<{ deletedId: number }>(`/api/vehicles/${id}`, {
      method: 'DELETE',
    }),

  getDrivers: (search?: string) => {
    const suffix = search ? `?search=${encodeURIComponent(search)}` : '';
    return request<Driver[]>(`/api/drivers${suffix}`);
  },

  addDriver: (payload: Partial<Driver>) =>
    request<Driver>('/api/drivers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateDriver: (id: number, payload: Partial<Driver>) =>
    request<Driver>(`/api/drivers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteDriver: (id: number) =>
    request<{ deletedId: number }>(`/api/drivers/${id}`, {
      method: 'DELETE',
    }),

  getTrips: () => request<Trip[]>('/api/trips'),

  addTrip: (payload: Partial<Trip>) =>
    request<Trip>('/api/trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTrip: (id: number, payload: Partial<Trip>) =>
    request<Trip>(`/api/trips/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteTrip: (id: number) =>
    request<{ deletedId: number }>(`/api/trips/${id}`, {
      method: 'DELETE',
    }),

  getMaintenance: () => request<MaintenanceRecord[]>('/api/maintenance'),

  addMaintenance: (payload: Partial<MaintenanceRecord>) =>
    request<MaintenanceRecord>('/api/maintenance', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteMaintenance: (id: number) =>
    request<{ deletedId: number }>(`/api/maintenance/${id}`, {
      method: 'DELETE',
    }),

  getChallans: () => request<Challan[]>('/api/challans'),

  addChallan: (payload: Partial<Challan>) =>
    request<Challan>('/api/challans', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateChallanStatus: (id: number, status: ChallanStatus) =>
    request<Challan>(`/api/challans/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  deleteChallan: (id: number) =>
    request<{ deletedId: number }>(`/api/challans/${id}`, {
      method: 'DELETE',
    }),

  getReports: () => request<ReportsData>('/api/reports'),

  getSettings: () => request<AdminProfile>('/api/settings'),

  updateProfile: (payload: Partial<AdminProfile>) =>
    request<AdminProfile>('/api/settings/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ updated: boolean }>('/api/settings/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};
