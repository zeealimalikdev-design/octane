import { describe, it, expect } from 'vitest';
import { evaluateServiceReminders } from '../src/utils/reminders';
import type { MaintenanceRecord } from '../src/types';

describe('Maintenance Reminders Engine', () => {
  it('correctly classifies overdue and upcoming service reminders based on date and odometer', () => {
    const today = new Date();
    const pastDate = new Date(today);
    pastDate.setDate(today.getDate() - 5);

    const futureDateSoon = new Date(today);
    futureDateSoon.setDate(today.getDate() + 7); // within 14 days threshold

    const records: MaintenanceRecord[] = [
      {
        id: 'm1',
        vehicleId: 'v1',
        date: '2026-01-01',
        odometer: 40000,
        category: 'Engine oil and filter',
        description: 'Oil change overdue by date',
        labourCost: 2000,
        partsCost: 6000,
        otherCharges: 0,
        totalCost: 8000,
        nextServiceDate: pastDate.toISOString().split('T')[0],
        nextServiceOdometer: 50000,
        reminderEnabled: true,
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
      {
        id: 'm2',
        vehicleId: 'v1',
        date: '2026-02-01',
        odometer: 42000,
        category: 'Brakes',
        description: 'Brake pads due soon',
        labourCost: 1500,
        partsCost: 5000,
        otherCharges: 0,
        totalCost: 6500,
        nextServiceDate: futureDateSoon.toISOString().split('T')[0],
        nextServiceOdometer: 45200, // current is 45000 -> 200 km remaining (within 500 km threshold)
        reminderEnabled: true,
        createdAt: '2026-02-01',
        updatedAt: '2026-02-01',
      },
      {
        id: 'm3',
        vehicleId: 'v1',
        date: '2026-03-01',
        odometer: 43000,
        category: 'Battery',
        description: 'Disabled reminder',
        labourCost: 500,
        partsCost: 12000,
        otherCharges: 0,
        totalCost: 12500,
        nextServiceDate: pastDate.toISOString().split('T')[0],
        reminderEnabled: false, // Disabled!
        createdAt: '2026-03-01',
        updatedAt: '2026-03-01',
      },
    ];

    const currentOdometer = 45000;
    const result = evaluateServiceReminders(records, currentOdometer, 14, 500);

    expect(result.overdue).toHaveLength(1);
    expect(result.overdue[0].maintenanceId).toBe('m1');
    expect(result.overdue[0].isOverdue).toBe(true);

    expect(result.upcoming).toHaveLength(1);
    expect(result.upcoming[0].maintenanceId).toBe('m2');
    expect(result.upcoming[0].isUpcoming).toBe(true);
    expect(result.upcoming[0].kmRemaining).toBe(200);

    // m3 was ignored because reminderEnabled: false
    expect(result.allActive).toHaveLength(2);
  });
});
