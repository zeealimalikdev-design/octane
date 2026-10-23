export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'plug-in hybrid' | 'electric' | 'cng' | 'other';
export type FillType = 'full' | 'partial' | 'unknown';
export type RecordType = 'standalone' | 'fuel' | 'maintenance';
export type ReportingPeriod = 'this_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'all_time';

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  variant?: string;
  registration?: string;
  vin?: string;
  fuelType: FuelType;
  engineCapacity?: string;
  transmission?: string;
  purchaseDate?: string;
  purchasePrice?: number;
  initialOdometer: number;
  currentOdometer: number;
  preferredCurrency: string;
  notes?: string;
  vehicleImage?: string; // Data URL
  createdAt: string;
  updatedAt: string;
}

export interface FuelRecord {
  id: string;
  vehicleId: string;
  date: string; // YYYY-MM-DDTHH:mm or YYYY-MM-DD
  odometer: number;
  litres: number;
  totalAmount: number;
  pricePerLitre: number;
  fuelStation?: string;
  fuelType: string;
  fillType: FillType;
  paymentMethod?: string;
  receiptRef?: string;
  notes?: string;
  calculatedEconomyL100km?: number | null;
  distanceSinceLastValidFill?: number | null;
  litresAttributedToInterval?: number | null;
  intervalStatus?: 'valid_full' | 'partial_accumulating' | 'first_record' | 'invalid_interval';
  odometerWarning?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  date: string;
  odometer: number;
  category: string;
  description: string;
  workshop?: string;
  labourCost: number;
  partsCost: number;
  otherCharges: number;
  totalCost: number;
  currency?: string;
  nextServiceDate?: string;
  nextServiceOdometer?: number;
  partsReplaced?: string;
  warrantyInfo?: string;
  invoiceRef?: string;
  notes?: string;
  reminderEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseRecord {
  id: string;
  vehicleId: string;
  date: string;
  odometer?: number | null;
  category: string;
  description: string;
  amount: number;
  currency: string;
  vendor?: string;
  paymentMethod?: string;
  receiptRef?: string;
  notes?: string;
  recordType: RecordType;
  relatedFuelId?: string;
  relatedMaintenanceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: string; // 'app_settings'
  currency: string;
  distanceUnit: 'km';
  volumeUnit: 'L';
  dateFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY';
  theme: 'dark' | 'light';
  defaultReportingPeriod: ReportingPeriod;
  reminderDaysThreshold: number;
  reminderKmThreshold: number;
  customExpenseCategories: string[];
  disabledExpenseCategories: string[];
  economyCalculationMethod: 'interval_full_tank';
  updatedAt: string;
}

export interface UnifiedLedgerItem {
  id: string;
  date: string;
  odometer?: number | null;
  category: string;
  description: string;
  amount: number;
  currency: string;
  vendor?: string;
  paymentMethod?: string;
  receiptRef?: string;
  recordType: RecordType;
  sourceId: string; // fuelRecord id, maintenanceRecord id, or expenseRecord id
  categoryType: 'running' | 'maintenance' | 'ownership' | 'other';
}

export interface FullBackupData {
  version: string;
  app:
    | 'OCTANE — Smart Car Wallet'
    | 'OCTANE - Smart Car Wallet'
    | 'PAW — Personal Auto Wallet'
    | 'PAW - Personal Auto Wallet';
  exportedAt: string;
  vehicle: Vehicle | null;
  fuelRecords: FuelRecord[];
  maintenanceRecords: MaintenanceRecord[];
  expenses: ExpenseRecord[];
  settings: AppSettings;
}

export interface ServiceReminder {
  id: string;
  maintenanceId: string;
  category: string;
  description: string;
  targetDate?: string;
  targetOdometer?: number;
  currentOdometer: number;
  todayDate: string;
  isOverdue: boolean;
  isUpcoming: boolean;
  daysRemaining?: number;
  kmRemaining?: number;
}
