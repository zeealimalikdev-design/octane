import { describe, it, expect } from 'vitest';
import { recalculateFuelSeries, calculateFuelStats } from '../src/utils/fuelCalculations';
import type { FuelRecord } from '../src/types';

describe('Fuel Calculations Engine', () => {
  it('calculates full tank to full tank interval accurately', () => {
    const records: FuelRecord[] = [
      {
        id: '1',
        vehicleId: 'v1',
        date: '2026-01-01',
        odometer: 10000,
        litres: 40,
        totalAmount: 10000,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
      {
        id: '2',
        vehicleId: 'v1',
        date: '2026-01-10',
        odometer: 10500,
        litres: 35,
        totalAmount: 8750,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-01-10',
        updatedAt: '2026-01-10',
      },
    ];

    const result = recalculateFuelSeries(records);
    expect(result).toHaveLength(2);
    // First record is baseline
    expect(result[0].calculatedEconomyL100km).toBeNull();
    expect(result[0].intervalStatus).toBe('first_record');

    // Second record: 35L / 500km * 100 = 7.00 L/100 km
    expect(result[1].distanceSinceLastValidFill).toBe(500);
    expect(result[1].litresAttributedToInterval).toBe(35);
    expect(result[1].calculatedEconomyL100km).toBe(7.0);
    expect(result[1].intervalStatus).toBe('valid_full');
  });

  it('accumulates partial fill-ups correctly matching the exact specification example', () => {
    // Specification example:
    // Previous full: 50,000 km
    // Partial: 10 litres
    // Ending full: 50,600 km, with 30 litres purchased
    // Fuel consumed = 10 + 30 = 40 litres
    // Distance = 600 km
    // Economy = 40 / 600 * 100 = 6.67 L/100 km
    const records: FuelRecord[] = [
      {
        id: '1',
        vehicleId: 'v1',
        date: '2026-02-01',
        odometer: 50000,
        litres: 45,
        totalAmount: 11250,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-02-01',
        updatedAt: '2026-02-01',
      },
      {
        id: '2',
        vehicleId: 'v1',
        date: '2026-02-05',
        odometer: 50300,
        litres: 10,
        totalAmount: 2500,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'partial',
        createdAt: '2026-02-05',
        updatedAt: '2026-02-05',
      },
      {
        id: '3',
        vehicleId: 'v1',
        date: '2026-02-12',
        odometer: 50600,
        litres: 30,
        totalAmount: 7500,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-02-12',
        updatedAt: '2026-02-12',
      },
    ];

    const result = recalculateFuelSeries(records);
    expect(result).toHaveLength(3);

    // Record 2 is partial
    expect(result[1].intervalStatus).toBe('partial_accumulating');
    expect(result[1].calculatedEconomyL100km).toBeNull();

    // Record 3 ends the interval
    expect(result[2].intervalStatus).toBe('valid_full');
    expect(result[2].distanceSinceLastValidFill).toBe(600);
    expect(result[2].litresAttributedToInterval).toBe(40);
    expect(result[2].calculatedEconomyL100km).toBe(6.67);
  });

  it('rejects or flags invalid/decreasing odometer readings without crashing', () => {
    const records: FuelRecord[] = [
      {
        id: '1',
        vehicleId: 'v1',
        date: '2026-03-01',
        odometer: 60000,
        litres: 40,
        totalAmount: 10000,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-03-01',
        updatedAt: '2026-03-01',
      },
      {
        id: '2',
        vehicleId: 'v1',
        date: '2026-03-05',
        odometer: 60000, // zero distance!
        litres: 30,
        totalAmount: 7500,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-03-05',
        updatedAt: '2026-03-05',
      },
    ];

    const result = recalculateFuelSeries(records);
    expect(result[1].calculatedEconomyL100km).toBeNull();
    expect(result[1].intervalStatus).toBe('invalid_interval');
    expect(result[1].odometerWarning).toBeDefined();
  });

  it('re-sorts out-of-order records chronologically', () => {
    const records: FuelRecord[] = [
      {
        id: '2',
        vehicleId: 'v1',
        date: '2026-04-10',
        odometer: 71000,
        litres: 40,
        totalAmount: 10000,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-04-10',
        updatedAt: '2026-04-10',
      },
      {
        id: '1',
        vehicleId: 'v1',
        date: '2026-04-01',
        odometer: 70500,
        litres: 35,
        totalAmount: 8750,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-04-01',
        updatedAt: '2026-04-01',
      },
    ];

    const result = recalculateFuelSeries(records);
    expect(result[0].id).toBe('1');
    expect(result[1].id).toBe('2');
    expect(result[1].distanceSinceLastValidFill).toBe(500);
    expect(result[1].calculatedEconomyL100km).toBe(8.0);
  });

  it('calculates weighted aggregate economy instead of naive averaging', () => {
    // Interval 1: 500 km, 30 L -> 6.0 L/100km
    // Interval 2: 1000 km, 90 L -> 9.0 L/100km
    // Naive average would be (6 + 9) / 2 = 7.5 L/100km
    // True weighted average: (30 + 90) / (500 + 1000) * 100 = 120 / 1500 * 100 = 8.0 L/100km
    const records: FuelRecord[] = [
      {
        id: '1',
        vehicleId: 'v1',
        date: '2026-05-01',
        odometer: 10000,
        litres: 40,
        totalAmount: 10000,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-05-01',
        updatedAt: '2026-05-01',
      },
      {
        id: '2',
        vehicleId: 'v1',
        date: '2026-05-10',
        odometer: 10500,
        litres: 30,
        totalAmount: 7500,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-05-10',
        updatedAt: '2026-05-10',
      },
      {
        id: '3',
        vehicleId: 'v1',
        date: '2026-05-25',
        odometer: 11500,
        litres: 90,
        totalAmount: 22500,
        pricePerLitre: 250,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-05-25',
        updatedAt: '2026-05-25',
      },
    ];

    const series = recalculateFuelSeries(records);
    const stats = calculateFuelStats(series);
    expect(stats.averageL100km).toBe(8.0);
    expect(stats.bestL100km).toBe(6.0);
    expect(stats.worstL100km).toBe(9.0);
  });
});
