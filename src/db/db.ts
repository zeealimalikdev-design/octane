import Dexie, { type Table } from 'dexie';
import type {
  Vehicle,
  FuelRecord,
  MaintenanceRecord,
  ExpenseRecord,
  AppSettings,
  FullBackupData,
} from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'global_settings',
  currency: 'PKR',
  distanceUnit: 'km',
  volumeUnit: 'L',
  dateFormat: 'YYYY-MM-DD',
  theme: 'dark',
  defaultReportingPeriod: 'this_month',
  reminderDaysThreshold: 14,
  reminderKmThreshold: 500,
  customExpenseCategories: [],
  disabledExpenseCategories: [],
  economyCalculationMethod: 'interval_full_tank',
  updatedAt: new Date().toISOString(),
};

export const PREDEFINED_CATEGORIES = {
  running: [
    'Fuel',
    'Engine oil and fluids',
    'Car wash',
    'Parking',
    'Tolls',
    'Other running costs',
  ],
  maintenance: [
    'Routine service',
    'Engine repairs',
    'Transmission and clutch',
    'Brakes',
    'Tyres',
    'Battery',
    'Suspension and steering',
    'Electrical repairs',
    'Air conditioning',
    'Bodywork and paint',
    'Parts and accessories',
    'Emergency repairs',
    'Other maintenance',
  ],
  ownership: [
    'Insurance',
    'Registration and renewal',
    'Vehicle inspection',
    'Taxes and fees',
    'Roadside assistance',
    'Loan or financing charges',
    'Depreciation',
    'Other ownership costs',
  ],
};

export class PawDatabase extends Dexie {
  vehicles!: Table<Vehicle, string>;
  fuelRecords!: Table<FuelRecord, string>;
  maintenanceRecords!: Table<MaintenanceRecord, string>;
  expenses!: Table<ExpenseRecord, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('PawAutoWalletDB');

    this.version(1).stores({
      vehicles: 'id, make, model, registration, fuelType',
      fuelRecords: 'id, vehicleId, date, odometer, fillType',
      maintenanceRecords: 'id, vehicleId, date, odometer, category',
      expenses: 'id, vehicleId, date, category, recordType, relatedFuelId, relatedMaintenanceId',
      settings: 'id',
    });

    this.on('populate', () => {
      this.settings.add(DEFAULT_SETTINGS);
    });
  }

  // Helper to ensure settings exist
  async getSettings(): Promise<AppSettings> {
    const existing = await this.settings.get('global_settings');
    if (existing) {
      return existing;
    }
    return DEFAULT_SETTINGS;
  }

  // Get active vehicle (first vehicle)
  async getActiveVehicle(): Promise<Vehicle | undefined> {
    const all = await this.vehicles.toArray();
    return all[0];
  }

  // Update vehicle current odometer if higher
  async syncVehicleOdometer(vehicleId: string, newOdometer: number): Promise<void> {
    const vehicle = await this.vehicles.get(vehicleId);
    if (vehicle && newOdometer > vehicle.currentOdometer) {
      await this.vehicles.update(vehicleId, {
        currentOdometer: newOdometer,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  // Create Full Backup JSON
  async exportFullBackup(): Promise<FullBackupData> {
    const [vehicle, fuelRecords, maintenanceRecords, expenses, settings] = await Promise.all([
      this.getActiveVehicle(),
      this.fuelRecords.toArray(),
      this.maintenanceRecords.toArray(),
      this.expenses.toArray(),
      this.getSettings(),
    ]);

    return {
      version: '1.0.0',
      app: 'OCTANE — Smart Car Wallet',
      exportedAt: new Date().toISOString(),
      vehicle: vehicle || null,
      fuelRecords,
      maintenanceRecords,
      expenses,
      settings,
    };
  }

  // Restore Full Backup JSON
  async restoreFullBackup(
    backup: FullBackupData,
    mode: 'overwrite' | 'merge'
  ): Promise<{ importedCounts: { fuel: number; maintenance: number; expenses: number } }> {
    if (
      !backup ||
      (!backup.app?.includes('OCTANE') && !backup.app?.includes('PAW'))
    ) {
      throw new Error('Invalid backup file. Not an OCTANE or PAW backup format.');
    }

    return await this.transaction(
      'rw',
      [this.vehicles, this.fuelRecords, this.maintenanceRecords, this.expenses, this.settings],
      async () => {
        if (mode === 'overwrite') {
          await this.vehicles.clear();
          await this.fuelRecords.clear();
          await this.maintenanceRecords.clear();
          await this.expenses.clear();
          await this.settings.clear();
        }

        if (backup.vehicle) {
          await this.vehicles.put(backup.vehicle);
        }

        if (backup.settings) {
          await this.settings.put({ ...DEFAULT_SETTINGS, ...backup.settings, id: 'global_settings' });
        }

        let fuelCount = 0;
        let maintCount = 0;
        let expCount = 0;

        if (Array.isArray(backup.fuelRecords)) {
          for (const item of backup.fuelRecords) {
            await this.fuelRecords.put(item);
            fuelCount++;
          }
        }

        if (Array.isArray(backup.maintenanceRecords)) {
          for (const item of backup.maintenanceRecords) {
            await this.maintenanceRecords.put(item);
            maintCount++;
          }
        }

        if (Array.isArray(backup.expenses)) {
          for (const item of backup.expenses) {
            await this.expenses.put(item);
            expCount++;
          }
        }

        return {
          importedCounts: {
            fuel: fuelCount,
            maintenance: maintCount,
            expenses: expCount,
          },
        };
      }
    );
  }

  // Factory reset / clear all data
  async resetAllData(): Promise<void> {
    await this.transaction(
      'rw',
      [this.vehicles, this.fuelRecords, this.maintenanceRecords, this.expenses, this.settings],
      async () => {
        await this.vehicles.clear();
        await this.fuelRecords.clear();
        await this.maintenanceRecords.clear();
        await this.expenses.clear();
        await this.settings.clear();
        await this.settings.put(DEFAULT_SETTINGS);
      }
    );
  }
}

export const db = new PawDatabase();
