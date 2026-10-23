import Papa from 'papaparse';
import type {
  FuelRecord,
  MaintenanceRecord,
  ExpenseRecord,
  FillType,
} from '../types';

// CSV Sample Templates Content (with explicitly marked EXAMPLE rows that import ignores)
export const CSV_TEMPLATES = {
  vehicle: `record_id,make,model,year,variant,registration,vin,fuel_type,engine_capacity_cc,transmission,purchase_date,purchase_price,initial_odometer_km,current_odometer_km,preferred_currency,notes
# Note: Delete example rows or leave record_id prefixed with EXAMPLE_. All dates must be YYYY-MM-DD.
EXAMPLE_1,Toyota,Corolla,2021,Altis Grande 1.8,ABC-1234,JT123456789012345,petrol,1800,automatic,2021-06-15,4200000,0,45200,PKR,"First owner family car"`,

  fuel: `record_id,date,odometer_km,litres,amount,currency,fuel_station,fill_type,notes
# Note: fill_type must be 'full' or 'partial'. Dates: YYYY-MM-DD or YYYY-MM-DDTHH:mm. Do not change headers.
EXAMPLE_1,2026-01-10T14:30,45000,42.5,12325,PKR,Shell Blue Area,full,Full tank fill-up
EXAMPLE_2,2026-01-22T09:15,45580,41.2,11948,PKR,Total Parco F-7,full,Highway trip fill-up`,

  maintenance: `record_id,date,odometer_km,category,description,workshop,labour_cost,parts_cost,other_cost,currency,next_service_date,next_service_odometer_km,notes
# Note: Amounts in preferred currency. Categories: Routine service, Engine oil, Brakes, Tyres, Battery, etc.
EXAMPLE_1,2026-01-15,45200,Engine oil and filter,Oil change 5W-30 synthetic with OEM filter,Toyota Capital,2500,8500,0,PKR,2026-07-15,50200,Standard periodic service`,

  expenses: `record_id,date,odometer_km,category,description,amount,currency,vendor,payment_method,receipt_reference,notes
# Note: For non-fuel non-service expenses (Car wash, Insurance, Tolls, Parking, Taxes, Accessories).
EXAMPLE_1,2026-01-05,,Insurance,Annual comprehensive motor insurance,55000,PKR,Jubilee Insurance,Online Transfer,POL-984321,Annual renewal
EXAMPLE_2,2026-01-18,45400,Tolls,M-2 Motorway toll Islamabad to Lahore,1200,PKR,One Network,M-Tag,TX-1092,Return journey`,
};

export const CSV_GUIDE_TEXT = `# OCTANE (Smart Car Wallet) — CSV Import & Export Guide

## Important Guidelines
1. **Offline & Private**: All CSV parsing and creation occurs entirely in your browser. Nothing is uploaded to any server.
2. **Date Format**: Use ISO format \`YYYY-MM-DD\` (e.g. \`2026-03-15\`) or \`YYYY-MM-DDTHH:mm\` for fuel purchases.
3. **Decimals & Numbers**: Use standard numerical values without commas or currency symbols (e.g. \`45.5\` not \`45,5\` or \`$45.5\`).
4. **Example Rows**: Sample rows starting with \`EXAMPLE_\` are automatically recognized and skipped during import.
5. **Fuel Fill Types**: Must be either \`full\` (for full tank) or \`partial\`. Accurate L/100 km fuel economy calculations rely on valid full-tank intervals.
6. **Maintenance & Expense Deduplication**: Fuel purchases and maintenance entries are already financial records. Do not duplicate them into the general expenses CSV.
`;

/**
 * Download a generated text/csv file directly in the browser
 */
export function downloadFile(content: string, filename: string, mimeType = 'text/csv;charset=utf-8;'): void {
  const blob = new Blob(['\uFEFF' + content], { type: mimeType }); // Add UTF-8 BOM for Excel compatibility
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Export Fuel Records to CSV
 */
export function exportFuelToCSV(records: FuelRecord[]): void {
  const data = records.map((r) => ({
    record_id: r.id,
    date: r.date,
    odometer_km: r.odometer,
    litres: r.litres,
    amount: r.totalAmount,
    currency: 'PKR',
    fuel_station: r.fuelStation || '',
    fill_type: r.fillType,
    notes: r.notes || '',
  }));

  const csv = Papa.unparse(data);
  const today = new Date().toISOString().split('T')[0];
  downloadFile(csv, `octane_fuel_export_${today}.csv`);
}

/**
 * Export Maintenance Records to CSV
 */
export function exportMaintenanceToCSV(records: MaintenanceRecord[]): void {
  const data = records.map((r) => ({
    record_id: r.id,
    date: r.date,
    odometer_km: r.odometer,
    category: r.category,
    description: r.description,
    workshop: r.workshop || '',
    labour_cost: r.labourCost || 0,
    parts_cost: r.partsCost || 0,
    other_cost: r.otherCharges || 0,
    total_cost: r.totalCost || 0,
    currency: r.currency || 'PKR',
    next_service_date: r.nextServiceDate || '',
    next_service_odometer_km: r.nextServiceOdometer || '',
    notes: r.notes || '',
  }));

  const csv = Papa.unparse(data);
  const today = new Date().toISOString().split('T')[0];
  downloadFile(csv, `octane_maintenance_export_${today}.csv`);
}

/**
 * Export Expenses Records to CSV
 */
export function exportExpensesToCSV(records: ExpenseRecord[]): void {
  const data = records.map((r) => ({
    record_id: r.id,
    date: r.date,
    odometer_km: r.odometer || '',
    category: r.category,
    description: r.description,
    amount: r.amount,
    currency: r.currency || 'PKR',
    vendor: r.vendor || '',
    payment_method: r.paymentMethod || '',
    receipt_reference: r.receiptRef || '',
    notes: r.notes || '',
  }));

  const csv = Papa.unparse(data);
  const today = new Date().toISOString().split('T')[0];
  downloadFile(csv, `octane_expenses_export_${today}.csv`);
}

export interface CSVParseResult {
  headers: string[];
  rows: Record<string, string>[];
  errors: string[];
}

/**
 * Parses raw CSV string safely using PapaParse
 */
export function parseCSVRaw(csvContent: string): CSVParseResult {
  const errors: string[] = [];
  const parsed = Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: 'greedy',
    comments: '#',
    transformHeader: (h) => h.trim(),
  });

  if (parsed.errors && parsed.errors.length > 0) {
    for (const err of parsed.errors) {
      errors.push(`Line ${err.row}: ${err.message}`);
    }
  }

  const rows = (parsed.data as Record<string, string>[]).filter((row) => {
    // Exclude rows marked as example
    const firstVal = Object.values(row)[0] || '';
    if (typeof firstVal === 'string' && firstVal.toUpperCase().startsWith('EXAMPLE_')) {
      return false;
    }
    // Also check record_id
    if (row.record_id && row.record_id.toUpperCase().startsWith('EXAMPLE_')) {
      return false;
    }
    return true;
  });

  return {
    headers: parsed.meta.fields || [],
    rows,
    errors,
  };
}

export interface ValidatedFuelRow {
  rowNumber: number;
  data: Partial<FuelRecord>;
  isValid: boolean;
  isDuplicate: boolean;
  existingId?: string;
  errors: string[];
  warnings: string[];
}

export function validateFuelImportRows(
  rows: Record<string, string>[],
  columnMap: Record<string, string>,
  existingRecords: FuelRecord[],
  vehicleId: string
): ValidatedFuelRow[] {
  const validated: ValidatedFuelRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i];
    const errors: string[] = [];
    const warnings: string[] = [];

    // Helper to get mapped value
    const getVal = (field: string) => {
      const colName = columnMap[field];
      return colName && raw[colName] ? String(raw[colName]).trim() : '';
    };

    const idVal = getVal('record_id');
    const dateVal = getVal('date');
    const odomVal = getVal('odometer_km') || getVal('odometer');
    const litresVal = getVal('litres');
    const amountVal = getVal('amount');
    const pplVal = getVal('price_per_litre') || getVal('price_per_l');
    const fillTypeVal = (getVal('fill_type') || 'full').toLowerCase();
    const stationVal = getVal('fuel_station');
    const notesVal = getVal('notes');

    if (!dateVal) {
      errors.push('Date is missing');
    }

    const odometer = Number(odomVal);
    if (isNaN(odometer) || odometer < 0) {
      errors.push('Valid non-negative odometer is required');
    }

    const amount = Number(amountVal);
    if (isNaN(amount) || amount < 0) {
      errors.push('Amount must be a non-negative number');
    }

    let litres = Number(litresVal);
    const ppl = Number(pplVal);
    if ((isNaN(litres) || litres <= 0) && !isNaN(amount) && amount > 0 && !isNaN(ppl) && ppl > 0) {
      litres = Number((amount / ppl).toFixed(2));
    }

    if (isNaN(litres) || litres <= 0) {
      errors.push('Litres must be a positive number');
    }

    let fillType: FillType = 'full';
    if (fillTypeVal.includes('part')) {
      fillType = 'partial';
    } else if (fillTypeVal.includes('full')) {
      fillType = 'full';
    } else {
      fillType = 'unknown';
      warnings.push(`Unknown fill type "${fillTypeVal}"; defaulting to unknown`);
    }

    // Check duplicate
    let isDuplicate = false;
    let matchId: string | undefined = undefined;

    if (idVal) {
      const match = existingRecords.find((r) => r.id === idVal);
      if (match) {
        isDuplicate = true;
        matchId = match.id;
      }
    }

    if (!isDuplicate) {
      // Cautious field matching (same date, odometer, and amount within 1)
      const match = existingRecords.find(
        (r) =>
          r.odometer === odometer &&
          r.date.startsWith(dateVal.slice(0, 10)) &&
          Math.abs(r.totalAmount - amount) < 1
      );
      if (match) {
        isDuplicate = true;
        matchId = match.id;
        warnings.push(`Matches existing record from ${match.date} (${match.odometer} km)`);
      }
    }

    const pricePerLitre = litres > 0 && amount > 0 ? Number((amount / litres).toFixed(2)) : 0;

    const recordData: Partial<FuelRecord> = {
      id: idVal || `fuel_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      vehicleId,
      date: dateVal,
      odometer,
      litres,
      totalAmount: amount,
      pricePerLitre,
      fillType,
      fuelStation: stationVal,
      notes: notesVal,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    validated.push({
      rowNumber: i + 1,
      data: recordData,
      isValid: errors.length === 0,
      isDuplicate,
      existingId: matchId,
      errors,
      warnings,
    });
  }

  return validated;
}

export interface ValidatedMaintenanceRow {
  rowNumber: number;
  data: Partial<MaintenanceRecord>;
  isValid: boolean;
  isDuplicate: boolean;
  existingId?: string;
  errors: string[];
  warnings: string[];
}

export function validateMaintenanceImportRows(
  rows: Record<string, string>[],
  columnMap: Record<string, string>,
  existingRecords: MaintenanceRecord[],
  vehicleId: string
): ValidatedMaintenanceRow[] {
  const validated: ValidatedMaintenanceRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i];
    const errors: string[] = [];
    const warnings: string[] = [];

    const getVal = (field: string) => {
      const colName = columnMap[field];
      return colName && raw[colName] ? String(raw[colName]).trim() : '';
    };

    const idVal = getVal('record_id');
    const dateVal = getVal('date');
    const odomVal = getVal('odometer_km') || getVal('odometer');
    const categoryVal = getVal('category') || 'Routine service';
    const descVal = getVal('description');
    const workshopVal = getVal('workshop');
    const labourVal = Number(getVal('labour_cost') || 0);
    const partsVal = Number(getVal('parts_cost') || 0);
    const otherVal = Number(getVal('other_cost') || 0);
    const totalValRaw = getVal('total_cost');
    const totalVal = totalValRaw ? Number(totalValRaw) : labourVal + partsVal + otherVal;
    const nextDate = getVal('next_service_date');
    const nextOdom = getVal('next_service_odometer_km') ? Number(getVal('next_service_odometer_km')) : undefined;
    const notesVal = getVal('notes');

    if (!dateVal) errors.push('Date is missing');
    const odometer = Number(odomVal);
    if (isNaN(odometer) || odometer < 0) errors.push('Valid odometer reading is required');
    if (!descVal) errors.push('Description is required');

    let isDuplicate = false;
    let matchId: string | undefined = undefined;

    if (idVal) {
      const match = existingRecords.find((r) => r.id === idVal);
      if (match) {
        isDuplicate = true;
        matchId = match.id;
      }
    }

    if (!isDuplicate) {
      const match = existingRecords.find(
        (r) =>
          r.odometer === odometer &&
          r.date.startsWith(dateVal.slice(0, 10)) &&
          r.category.toLowerCase() === categoryVal.toLowerCase()
      );
      if (match) {
        isDuplicate = true;
        matchId = match.id;
        warnings.push(`Matches existing maintenance record on ${match.date}`);
      }
    }

    const recordData: Partial<MaintenanceRecord> = {
      id: idVal || `maint_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      vehicleId,
      date: dateVal,
      odometer,
      category: categoryVal,
      description: descVal,
      workshop: workshopVal,
      labourCost: isNaN(labourVal) ? 0 : labourVal,
      partsCost: isNaN(partsVal) ? 0 : partsVal,
      otherCharges: isNaN(otherVal) ? 0 : otherVal,
      totalCost: isNaN(totalVal) ? 0 : totalVal,
      currency: 'PKR',
      nextServiceDate: nextDate || undefined,
      nextServiceOdometer: nextOdom,
      reminderEnabled: !!(nextDate || nextOdom),
      notes: notesVal,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    validated.push({
      rowNumber: i + 1,
      data: recordData,
      isValid: errors.length === 0,
      isDuplicate,
      existingId: matchId,
      errors,
      warnings,
    });
  }

  return validated;
}

export interface ValidatedExpenseRow {
  rowNumber: number;
  data: Partial<ExpenseRecord>;
  isValid: boolean;
  isDuplicate: boolean;
  existingId?: string;
  errors: string[];
  warnings: string[];
}

export function validateExpenseImportRows(
  rows: Record<string, string>[],
  columnMap: Record<string, string>,
  existingRecords: ExpenseRecord[],
  vehicleId: string
): ValidatedExpenseRow[] {
  const validated: ValidatedExpenseRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i];
    const errors: string[] = [];
    const warnings: string[] = [];

    const getVal = (field: string) => {
      const colName = columnMap[field];
      return colName && raw[colName] ? String(raw[colName]).trim() : '';
    };

    const idVal = getVal('record_id');
    const dateVal = getVal('date');
    const odomVal = getVal('odometer_km') || getVal('odometer');
    const categoryVal = getVal('category') || 'Other running costs';
    const descVal = getVal('description');
    const amountVal = Number(getVal('amount'));
    const vendorVal = getVal('vendor');
    const paymentVal = getVal('payment_method');
    const receiptVal = getVal('receipt_reference');
    const notesVal = getVal('notes');

    if (!dateVal) errors.push('Date is missing');
    if (!descVal) errors.push('Description is required');
    if (isNaN(amountVal) || amountVal <= 0) errors.push('Amount must be a positive number');

    const odometer = odomVal ? Number(odomVal) : undefined;

    let isDuplicate = false;
    let matchId: string | undefined = undefined;

    if (idVal) {
      const match = existingRecords.find((r) => r.id === idVal);
      if (match) {
        isDuplicate = true;
        matchId = match.id;
      }
    }

    if (!isDuplicate) {
      const match = existingRecords.find(
        (r) =>
          r.date.startsWith(dateVal.slice(0, 10)) &&
          Math.abs(r.amount - amountVal) < 1 &&
          r.category.toLowerCase() === categoryVal.toLowerCase()
      );
      if (match) {
        isDuplicate = true;
        matchId = match.id;
        warnings.push(`Matches existing expense on ${match.date} (${match.category})`);
      }
    }

    const recordData: Partial<ExpenseRecord> = {
      id: idVal || `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      vehicleId,
      date: dateVal,
      odometer: isNaN(odometer as number) ? undefined : odometer,
      category: categoryVal,
      description: descVal,
      amount: isNaN(amountVal) ? 0 : amountVal,
      currency: 'PKR',
      vendor: vendorVal,
      paymentMethod: paymentVal,
      receiptRef: receiptVal,
      recordType: 'standalone',
      notes: notesVal,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    validated.push({
      rowNumber: i + 1,
      data: recordData,
      isValid: errors.length === 0,
      isDuplicate,
      existingId: matchId,
      errors,
      warnings,
    });
  }

  return validated;
}
