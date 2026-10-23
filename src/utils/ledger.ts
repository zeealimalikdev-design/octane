import type {
  FuelRecord,
  MaintenanceRecord,
  ExpenseRecord,
  UnifiedLedgerItem,
  RecordType,
} from '../types';

/**
 * Builds a unified, deduplicated expense ledger from authoritative records:
 * 1. Authoritative FuelRecords -> Ledger transactions (type: 'fuel')
 * 2. Authoritative MaintenanceRecords -> Ledger transactions (type: 'maintenance')
 * 3. Standalone ExpenseRecords (type: 'standalone')
 *    - Ignores any expense record that is linked to a fuel or maintenance record (relatedFuelId or relatedMaintenanceId)
 *      to strictly prevent double-counting.
 */
export function buildUnifiedLedger(
  fuelRecords: FuelRecord[],
  maintenanceRecords: MaintenanceRecord[],
  expenses: ExpenseRecord[],
  preferredCurrency: string = 'PKR'
): UnifiedLedgerItem[] {
  const ledger: UnifiedLedgerItem[] = [];

  // Track linked IDs to ensure no duplicates
  const linkedFuelIds = new Set<string>();
  const linkedMaintIds = new Set<string>();

  for (const exp of expenses) {
    if (exp.relatedFuelId) linkedFuelIds.add(exp.relatedFuelId);
    if (exp.relatedMaintenanceId) linkedMaintIds.add(exp.relatedMaintenanceId);
  }

  // 1. Authoritative Fuel Transactions
  for (const fuel of fuelRecords) {
    ledger.push({
      id: `ledger-fuel-${fuel.id}`,
      sourceId: fuel.id,
      recordType: 'fuel',
      date: fuel.date,
      odometer: fuel.odometer,
      category: 'Fuel',
      description: `Fuel fill-up (${fuel.litres}L @ ${fuel.pricePerLitre ? fuel.pricePerLitre.toFixed(2) : ''} ${fuel.fuelStation ? 'at ' + fuel.fuelStation : ''})`,
      amount: fuel.totalAmount || 0,
      currency: preferredCurrency,
      vendor: fuel.fuelStation,
      paymentMethod: fuel.paymentMethod,
      receiptRef: fuel.receiptRef,
      categoryType: 'running',
    });
  }

  // 2. Authoritative Maintenance Transactions
  for (const maint of maintenanceRecords) {
    ledger.push({
      id: `ledger-maint-${maint.id}`,
      sourceId: maint.id,
      recordType: 'maintenance',
      date: maint.date,
      odometer: maint.odometer,
      category: maint.category || 'Maintenance',
      description: maint.description || 'Vehicle Service & Repair',
      amount: maint.totalCost || 0,
      currency: maint.currency || preferredCurrency,
      vendor: maint.workshop,
      paymentMethod: undefined,
      receiptRef: maint.invoiceRef,
      categoryType: 'maintenance',
    });
  }

  // 3. Standalone Expenses (strictly skipping duplicates / links)
  for (const exp of expenses) {
    if (exp.relatedFuelId || exp.relatedMaintenanceId) {
      // Linked to authoritative record; already captured above to prevent double-counting
      continue;
    }

    if (exp.recordType === 'fuel' || exp.recordType === 'maintenance') {
      // If an expense record has recordType marked fuel/maint but without explicit id link,
      // it is a standalone entry categorized as such
    }

    const catLower = exp.category.toLowerCase();
    let categoryType: 'running' | 'maintenance' | 'ownership' | 'other' = 'running';

    if (
      catLower.includes('insurance') ||
      catLower.includes('tax') ||
      catLower.includes('registration') ||
      catLower.includes('inspection') ||
      catLower.includes('loan') ||
      catLower.includes('depreciation') ||
      catLower.includes('roadside') ||
      catLower.includes('ownership')
    ) {
      categoryType = 'ownership';
    } else if (
      catLower.includes('service') ||
      catLower.includes('repair') ||
      catLower.includes('brake') ||
      catLower.includes('tyre') ||
      catLower.includes('tire') ||
      catLower.includes('battery') ||
      catLower.includes('filter')
    ) {
      categoryType = 'maintenance';
    } else {
      categoryType = 'running';
    }

    ledger.push({
      id: `ledger-exp-${exp.id}`,
      sourceId: exp.id,
      recordType: 'standalone',
      date: exp.date,
      odometer: exp.odometer,
      category: exp.category,
      description: exp.description,
      amount: exp.amount || 0,
      currency: exp.currency || preferredCurrency,
      vendor: exp.vendor,
      paymentMethod: exp.paymentMethod,
      receiptRef: exp.receiptRef,
      categoryType,
    });
  }

  // Sort newest first
  ledger.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return ledger;
}

export interface ExpenseBreakdown {
  total: number;
  fuelTotal: number;
  maintenanceTotal: number;
  otherRunningTotal: number;
  ownershipTotal: number;
  byCategory: Record<string, number>;
  byRecordType: Record<RecordType, number>;
}

export function calculateExpenseBreakdown(ledgerItems: UnifiedLedgerItem[]): ExpenseBreakdown {
  let total = 0;
  let fuelTotal = 0;
  let maintenanceTotal = 0;
  let otherRunningTotal = 0;
  let ownershipTotal = 0;

  const byCategory: Record<string, number> = {};
  const byRecordType: Record<RecordType, number> = {
    fuel: 0,
    maintenance: 0,
    standalone: 0,
  };

  for (const item of ledgerItems) {
    const amount = item.amount || 0;
    total += amount;

    // Track by record type
    byRecordType[item.recordType] = (byRecordType[item.recordType] || 0) + amount;

    // Track by category
    byCategory[item.category] = (byCategory[item.category] || 0) + amount;

    // Subtotals
    if (item.recordType === 'fuel' || item.category.toLowerCase() === 'fuel') {
      fuelTotal += amount;
    } else if (item.recordType === 'maintenance' || item.categoryType === 'maintenance') {
      maintenanceTotal += amount;
    } else if (item.categoryType === 'ownership') {
      ownershipTotal += amount;
    } else {
      otherRunningTotal += amount;
    }
  }

  return {
    total: Number(total.toFixed(2)),
    fuelTotal: Number(fuelTotal.toFixed(2)),
    maintenanceTotal: Number(maintenanceTotal.toFixed(2)),
    otherRunningTotal: Number(otherRunningTotal.toFixed(2)),
    ownershipTotal: Number(ownershipTotal.toFixed(2)),
    byCategory,
    byRecordType,
  };
}

/**
 * Calculates Operating Cost per Kilometre and Total Ownership Cost per Kilometre
 * Cost per km = selected expenses ÷ distance travelled during same period.
 * Edge cases: distance <= 0 returns null (displayed as "Insufficient mileage data").
 */
export function calculateCostPerKm(
  ledgerItems: UnifiedLedgerItem[],
  minOdometer?: number | null,
  maxOdometer?: number | null
): {
  operatingCostPerKm: number | null;
  totalCostPerKm: number | null;
  distanceKm: number;
} {
  // If odometers not explicitly provided, deduce from items that have valid odometers
  let odoms: number[] = [];
  if (minOdometer !== undefined && maxOdometer !== undefined && minOdometer !== null && maxOdometer !== null) {
    odoms = [minOdometer, maxOdometer];
  } else {
    odoms = ledgerItems
      .map((i) => i.odometer)
      .filter((o): o is number => typeof o === 'number' && !isNaN(o));
  }

  if (odoms.length < 2) {
    return { operatingCostPerKm: null, totalCostPerKm: null, distanceKm: 0 };
  }

  const minOdom = Math.min(...odoms);
  const maxOdom = Math.max(...odoms);
  const distance = maxOdom - minOdom;

  if (distance <= 0) {
    return { operatingCostPerKm: null, totalCostPerKm: null, distanceKm: 0 };
  }

  let operatingTotal = 0;
  let totalAll = 0;

  for (const item of ledgerItems) {
    totalAll += item.amount || 0;
    // Exclude ownership (e.g. loan principal, depreciation, annual taxes) from ordinary operating costs
    if (item.categoryType !== 'ownership') {
      operatingTotal += item.amount || 0;
    }
  }

  const operatingCostPerKm = Number((operatingTotal / distance).toFixed(2));
  const totalCostPerKm = Number((totalAll / distance).toFixed(2));

  return {
    operatingCostPerKm,
    totalCostPerKm,
    distanceKm: distance,
  };
}
