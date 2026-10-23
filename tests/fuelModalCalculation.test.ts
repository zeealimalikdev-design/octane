import { describe, it, expect } from 'vitest';
import { validateFuelImportRows } from '../src/utils/csv';

describe('Fuel Litres Auto-Calculation', () => {
  it('calculates litres = totalAmount / pricePerLitre accurately', () => {
    const totalPaid = 3000;
    const pricePerLitre = 379.17;
    const calculatedLitres = Number((totalPaid / pricePerLitre).toFixed(2));
    expect(calculatedLitres).toBe(7.91);
  });

  it('auto-derives missing litres during CSV import when amount and price per litre are given', () => {
    const rows = [
      {
        record_id: 'r1',
        date: '2026-10-23',
        odometer_km: '50000',
        litres: '', // Empty litres!
        amount: '3000',
        price_per_litre: '379.17',
        fill_type: 'full',
      },
    ];

    const columnMap = {
      record_id: 'record_id',
      date: 'date',
      odometer_km: 'odometer_km',
      litres: 'litres',
      amount: 'amount',
      price_per_litre: 'price_per_litre',
      fill_type: 'fill_type',
    };

    const validated = validateFuelImportRows(rows, columnMap, [], 'v1');
    expect(validated[0].isValid).toBe(true);
    expect(validated[0].data.litres).toBe(7.91);
    expect(validated[0].data.totalAmount).toBe(3000);
  });
});
