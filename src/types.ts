export type VehicleType = 'Car' | 'Bus' | 'Truck';
export type VehicleStatus = 'Available' | 'In Use' | 'Under Maintenance';
export type TripStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
export type ChallanStatus = 'Pending' | 'Paid' | 'Cancelled';

export interface AdminProfile {
  username: string;
  fullName: string;
  email: string;
  role: string;
  department: string;
}

export interface Vehicle {
  vehicleId: number;
  vehicleName: string;
  vehicleModel: string;
  registrationNumber: string;
  vehicleType: VehicleType;
  color: string;
  manufacturingYear: number;
  fuelType: string;
  seatingCapacity: number;
  driverName: string;
  status: VehicleStatus;
  purchaseDate: string;
  ratePerKm: number;
  operationalProfile: string;
  specialtyDetail?: string;
}

export interface Driver {
  driverId: number;
  fullName: string;
  phoneNumber: string;
  licenseNumber: string;
  licenseExpiryDate: string;
  address: string;
  assignedVehicle: string;
  linkedVehicleReg?: string;
}

export interface Trip {
  tripId: number;
  vehicle: string;
  driver: string;
  startLocation: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  distance: number;
  status: TripStatus;
  estimatedCost: number;
  vehicleType?: string;
}

export interface MaintenanceRecord {
  recordId: number;
  vehicle: string;
  maintenanceType: string;
  maintenanceDate: string;
  description: string;
  cost: number;
  nextServiceDate: string;
}

export interface DashboardData {
  stats: {
    totalVehicles: number;
    availableVehicles: number;
    vehiclesInUse: number;
    vehiclesUnderMaintenance: number;
    totalDrivers: number;
    totalMaintenance: number;
    totalTrips: number;
    totalMaintenanceCost: number;
    totalDistanceKm: number;
  };
  categories: {
    Car: number;
    Bus: number;
    Truck: number;
  };
  monthlyTrips: Array<{ month: string; count: number }>;
  recentTrips: Trip[];
  maintenanceVehicles: Vehicle[];
  drivers: Driver[];
  maintenance: MaintenanceRecord[];
}

export interface ReportsData {
  summary: {
    totalVehicles: number;
    availableVehicles: number;
    vehiclesInUse: number;
    vehiclesUnderMaintenance: number;
    totalDrivers: number;
    totalTrips: number;
    totalMaintenanceRecords: number;
    totalMaintenanceCost: number;
    totalDistanceKm: number;
  };
  vehicles: Vehicle[];
  drivers: Driver[];
  trips: Trip[];
  maintenance: MaintenanceRecord[];
}

export interface Challan {
  challanId: number;
  challanNumber: string;
  issueDate: string;
  vehicleName: string;
  driverName: string;
  consignor: string;
  consignee: string;
  startLocation: string;
  destination: string;
  cargoDescription: string;
  wheelCount: number;
  distanceKm: number;
  loadTons: number;
  ratePerKm: number;
  loadRatePerTonKm: number;
  distanceCharge: number;
  loadCharge: number;
  wheelerSurcharge: number;
  totalAmount: number;
  status: ChallanStatus;
}

export type ActivePage =
  | 'dashboard'
  | 'live'
  | 'vehicles'
  | 'drivers'
  | 'trips'
  | 'challans'
  | 'maintenance'
  | 'reports'
  | 'settings';
