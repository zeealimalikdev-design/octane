import { describe, it, expect } from 'vitest';
import { buildUnifiedLedger, calculateExpenseBreakdown, calculateCostPerKm } from '../src/utils/ledger';
import type { FuelRecord, MaintenanceRecord, ExpenseRecord } from '../src/types';

describe('Unified Ledger & Expense Engine', () => {
  it('combines authoritative fuel, maintenance, and standalone expenses without double counting', () => {
    const fuelRecords: FuelRecord[] = [
      {
        id: 'f1',
        vehicleId: 'v1',
        date: '2026-06-01',
        odometer: 20000,
        litres: 40,
        totalAmount: 10000,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-06-01',
        updatedAt: '2026-06-01',
      },
    ];

    const maintenanceRecords: MaintenanceRecord[] = [
      {
        id: 'm1',
        vehicleId: 'v1',
        date: '2026-06-05',
        odometer: 20200,
        category: 'Engine oil and filter',
        description: 'Oil change',
        labourCost: 2000,
        partsCost: 6000,
        otherCharges: 0,
        totalCost: 8000,
        currency: 'PKR',
        reminderEnabled: false,
        createdAt: '2026-06-05',
        updatedAt: '2026-06-05',
      },
    ];

    const expenses: ExpenseRecord[] = [
      // Standalone expense
      {
        id: 'e1',
        vehicleId: 'v1',
        date: '2026-06-08',
        odometer: 20300,
        category: 'Car wash',
        description: 'Detailing',
        amount: 1500,
        currency: 'PKR',
        recordType: 'standalone',
        createdAt: '2026-06-08',
        updatedAt: '2026-06-08',
      },
      // Duplicate link entry that should NOT be double counted
      {
        id: 'e2',
        vehicleId: 'v1',
        date: '2026-06-01',
        category: 'Fuel',
        description: 'Linked fuel duplicate',
        amount: 10000,
        currency: 'PKR',
        recordType: 'fuel',
        relatedFuelId: 'f1', // LINKED!
        createdAt: '2026-06-01',
        updatedAt: '2026-06-01',
      },
    ];

    const ledger = buildUnifiedLedger(fuelRecords, maintenanceRecords, expenses, 'PKR');
    expect(ledger).toHaveLength(3); // f1, m1, e1 (e2 is excluded because it's linked)

    const breakdown = calculateExpenseBreakdown(ledger);
    expect(breakdown.fuelTotal).toBe(10000);
    expect(breakdown.maintenanceTotal).toBe(8000);
    expect(breakdown.otherRunningTotal).toBe(1500);
    expect(breakdown.total).toBe(19500);
  });

  it('calculates cost per km accurately and handles insufficient mileage data', () => {
    const fuelRecords: FuelRecord[] = [
      {
        id: 'f1',
        vehicleId: 'v1',
        date: '2026-07-01',
        odometer: 30000,
        litres: 50,
        totalAmount: 12500,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-07-01',
        updatedAt: '2026-07-01',
      },
      {
        id: 'f2',
        vehicleId: 'v1',
        date: '2026-07-15',
        odometer: 31000, // 1000 km travelled
        litres: 50,
        totalAmount: 12500,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-07-15',
        updatedAt: '2026-07-15',
      },
    ];

    const ledger = buildUnifiedLedger(fuelRecords, [], [], 'PKR');
    const result = calculateCostPerKm(ledger);
    expect(result.distanceKm).toBe(1000);
    // Total spent: 25,000 / 1000 = 25.00 PKR/km
    expect(result.operatingCostPerKm).toBe(25.0);

    // Edge case: single record with no distance
    const singleRecordLedger = buildUnifiedLedger([fuelRecords[0]], [], [], 'PKR');
    const edgeResult = calculateCostPerKm(singleRecordLedger);
    expect(edgeResult.operatingCostPerKm).toBeNull();
    expect(edgeResult.distanceKm).toBe(0);
  });
});
