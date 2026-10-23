import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../src/db/db';
import type { FullBackupData, Vehicle, FuelRecord } from '../src/types';

describe('IndexedDB Persistence & Backup Engine', () => {
  beforeEach(async () => {
    await db.resetAllData();
  });

  it('exports and restores full JSON backup accurately with overwrite mode', async () => {
    const testVehicle: Vehicle = {
      id: 'v1',
      make: 'Honda',
      model: 'Civic',
      year: 2022,
      fuelType: 'petrol',
      initialOdometer: 1000,
      currentOdometer: 15000,
      preferredCurrency: 'PKR',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    };

    const testFuel: FuelRecord = {
      id: 'f1',
      vehicleId: 'v1',
      date: '2026-01-10',
      odometer: 2000,
      litres: 40,
      totalAmount: 10000,
      pricePerLitre: 250,
      fuelType: 'petrol',
      fillType: 'full',
      createdAt: '2026-01-10',
      updatedAt: '2026-01-10',
    };

    await db.vehicles.put(testVehicle);
    await db.fuelRecords.put(testFuel);

    // Export
    const backup = await db.exportFullBackup();
    expect(backup.app).toBe('OCTANE — Smart Car Wallet');
    expect(backup.vehicle?.model).toBe('Civic');
    expect(backup.fuelRecords).toHaveLength(1);

    // Wipe DB
    await db.resetAllData();
    const countBefore = await db.fuelRecords.count();
    expect(countBefore).toBe(0);

    // Restore
    const result = await db.restoreFullBackup(backup, 'overwrite');
    expect(result.importedCounts.fuel).toBe(1);

    const vehicleAfter = await db.getActiveVehicle();
    expect(vehicleAfter?.model).toBe('Civic');

    const fuelAfter = await db.fuelRecords.get('f1');
    expect(fuelAfter?.odometer).toBe(2000);
  });

  it('rejects corrupt or alien backup files', async () => {
    const badBackup = {
      version: '1.0.0',
      app: 'Another Random App',
    } as unknown as FullBackupData;

    await expect(db.restoreFullBackup(badBackup, 'overwrite')).rejects.toThrow();
  });
});
