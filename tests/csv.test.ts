import { describe, it, expect } from 'vitest';
import { parseCSVRaw, validateFuelImportRows, CSV_TEMPLATES } from '../src/utils/csv';
import type { FuelRecord } from '../src/types';

describe('CSV Engine & Template Parsing', () => {
  it('parses valid CSV with quotes and commas safely and ignores EXAMPLE rows', () => {
    const rawCsv = `record_id,date,odometer_km,litres,amount,currency,fuel_station,fill_type,notes
EXAMPLE_1,2026-01-01,10000,40,10000,PKR,"Shell, Blue Area",full,Sample row
f1,2026-08-01,40000,45.5,12000,PKR,"Total Parco, Main Blvd",full,"Long highway drive, AC on"`;

    const parsed = parseCSVRaw(rawCsv);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.rows).toHaveLength(1); // EXAMPLE_1 was skipped!
    expect(parsed.rows[0].record_id).toBe('f1');
    expect(parsed.rows[0].fuel_station).toBe('Total Parco, Main Blvd');
    expect(parsed.rows[0].notes).toBe('Long highway drive, AC on');
  });

  it('validates fuel import rows and catches missing dates or invalid odometers', () => {
    const rows = [
      {
        record_id: 'row1',
        date: '2026-08-10',
        odometer_km: '41000',
        litres: '40',
        amount: '10000',
        fill_type: 'full',
      },
      {
        record_id: 'row2',
        date: '', // Invalid missing date
        odometer_km: '-50', // Negative
        litres: '0', // Non-positive
        amount: '100',
        fill_type: 'full',
      },
    ];

    const columnMap = {
      record_id: 'record_id',
      date: 'date',
      odometer_km: 'odometer_km',
      litres: 'litres',
      amount: 'amount',
      fill_type: 'fill_type',
    };

    const validated = validateFuelImportRows(rows, columnMap, [], 'v1');
    expect(validated[0].isValid).toBe(true);
    expect(validated[1].isValid).toBe(false);
    expect(validated[1].errors.length).toBeGreaterThanOrEqual(3);
  });

  it('detects duplicates when importing identical records', () => {
    const existing: FuelRecord[] = [
      {
        id: 'existing_1',
        vehicleId: 'v1',
        date: '2026-09-01T10:00',
        odometer: 45000,
        litres: 40,
        totalAmount: 11000,
        pricePerLitre: 275,
        fuelType: 'petrol',
        fillType: 'full',
        createdAt: '2026-09-01',
        updatedAt: '2026-09-01',
      },
    ];

    const rows = [
      {
        record_id: 'existing_1',
        date: '2026-09-01T10:00',
        odometer_km: '45000',
        litres: '40',
        amount: '11000',
      },
    ];

    const columnMap = {
      record_id: 'record_id',
      date: 'date',
      odometer_km: 'odometer_km',
      litres: 'litres',
      amount: 'amount',
    };

    const validated = validateFuelImportRows(rows, columnMap, existing, 'v1');
    expect(validated[0].isDuplicate).toBe(true);
    expect(validated[0].existingId).toBe('existing_1');
  });

  it('ensures sample templates have valid headers and rows', () => {
    const fuelParsed = parseCSVRaw(CSV_TEMPLATES.fuel);
    expect(fuelParsed.headers).toContain('record_id');
    expect(fuelParsed.headers).toContain('date');
    expect(fuelParsed.headers).toContain('odometer_km');
    expect(fuelParsed.headers).toContain('litres');

    const maintParsed = parseCSVRaw(CSV_TEMPLATES.maintenance);
    expect(maintParsed.headers).toContain('category');
    expect(maintParsed.headers).toContain('labour_cost');
  });
});
