import type { FuelRecord } from '../types';

export interface RecalculatedFuelRecord extends FuelRecord {
  calculatedEconomyL100km: number | null;
  distanceSinceLastValidFill: number | null;
  litresAttributedToInterval: number | null;
  intervalStatus: 'valid_full' | 'partial_accumulating' | 'first_record' | 'invalid_interval';
  odometerWarning?: string;
}

/**
 * Calculates fuel economy for an array of FuelRecords according to the strict full-tank interval logic:
 *
 * 1. Sort records chronologically (by odometer ascending, secondary by date).
 * 2. Maintain a pointer to the previous valid full fill-up: `lastFullFill`.
 * 3. Accumulate partial litres purchased between full fills in `accumulatedPartialLitres`.
 * 4. When a full fill-up is encountered:
 *    - If there was a preceding valid full fill:
 *        Distance = currentOdometer - lastFullFill.odometer
 *        Total Litres = accumulatedPartialLitres + currentRecord.litres
 *        If Distance > 0:
 *          L/100 km = (Total Litres / Distance) * 100
 *          Status = 'valid_full'
 *        Else:
 *          Distance <= 0 warning, economy = null, status = 'invalid_interval'
 *        Reset accumulatedPartialLitres = 0
 *        Update lastFullFill = currentRecord
 *    - If no preceding full fill:
 *        Status = 'first_record', economy = null, update lastFullFill = currentRecord.
 * 5. When a partial fill-up is encountered:
 *    - Status = 'partial_accumulating'
 *    - Add litres to accumulatedPartialLitres
 *    - economy = null
 * 6. Checks for decreasing odometers and flags warnings.
 */
export function recalculateFuelSeries(records: FuelRecord[]): RecalculatedFuelRecord[] {
  if (!records || records.length === 0) {
    return [];
  }

  // Create a shallow copy and sort primarily by odometer ascending, secondarily by date
  const sorted = [...records].sort((a, b) => {
    if (a.odometer !== b.odometer) {
      return a.odometer - b.odometer;
    }
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });

  const results: RecalculatedFuelRecord[] = [];
  let lastValidFullFill: FuelRecord | null = null;
  let accumulatedPartialLitres = 0;
  let lastSeenOdometer: number | null = null;

  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    let warning: string | undefined = undefined;

    // Check for decreasing odometer
    if (lastSeenOdometer !== null && current.odometer < lastSeenOdometer) {
      warning = `Odometer (${current.odometer} km) is less than previous reading (${lastSeenOdometer} km). Please verify.`;
    }
    lastSeenOdometer = current.odometer;

    if (current.fillType === 'full') {
      if (!lastValidFullFill) {
        // First full fill-up in series — baseline only
        results.push({
          ...current,
          calculatedEconomyL100km: null,
          distanceSinceLastValidFill: null,
          litresAttributedToInterval: null,
          intervalStatus: 'first_record',
          odometerWarning: warning,
        });
        lastValidFullFill = current;
        accumulatedPartialLitres = 0;
      } else {
        const distance = current.odometer - lastValidFullFill.odometer;
        const totalIntervalLitres = accumulatedPartialLitres + current.litres;

        if (distance > 0 && totalIntervalLitres > 0) {
          const lPer100Km = Number(((totalIntervalLitres / distance) * 100).toFixed(2));
          results.push({
            ...current,
            calculatedEconomyL100km: lPer100Km,
            distanceSinceLastValidFill: distance,
            litresAttributedToInterval: Number(totalIntervalLitres.toFixed(2)),
            intervalStatus: 'valid_full',
            odometerWarning: warning,
          });
          // Successful calculation: reset partial accumulator and set new baseline
          accumulatedPartialLitres = 0;
          lastValidFullFill = current;
        } else {
          // Distance <= 0 or zero litres
          const distWarning = distance <= 0
            ? `Distance between fill-ups is ${distance} km (non-positive). Fuel economy cannot be calculated.`
            : warning;

          results.push({
            ...current,
            calculatedEconomyL100km: null,
            distanceSinceLastValidFill: distance <= 0 ? null : distance,
            litresAttributedToInterval: null,
            intervalStatus: 'invalid_interval',
            odometerWarning: distWarning || warning,
          });
          // Do not advance lastValidFullFill if distance was non-positive
        }
      }
    } else if (current.fillType === 'partial') {
      accumulatedPartialLitres += current.litres;
      results.push({
        ...current,
        calculatedEconomyL100km: null,
        distanceSinceLastValidFill: null,
        litresAttributedToInterval: null,
        intervalStatus: 'partial_accumulating',
        odometerWarning: warning,
      });
    } else {
      // 'unknown' fill type - cannot reliably anchor an interval
      results.push({
        ...current,
        calculatedEconomyL100km: null,
        distanceSinceLastValidFill: null,
        litresAttributedToInterval: null,
        intervalStatus: 'invalid_interval',
        odometerWarning: warning || 'Fill-up type is unknown; cannot compute tank interval.',
      });
    }
  }

  return results;
}

export interface FuelStatsSummary {
  totalLitres: number;
  totalExpenditure: number;
  totalDistanceTravelled: number;
  averageL100km: number | null;
  bestL100km: number | null;
  worstL100km: number | null;
  latestL100km: number | null;
  validIntervalCount: number;
}

/**
 * Calculates aggregate fuel statistics for a given list of processed records.
 * Uses the exact aggregate formula:
 * Total litres in valid intervals ÷ Total distance in those intervals × 100
 */
export function calculateFuelStats(records: RecalculatedFuelRecord[]): FuelStatsSummary {
  let totalLitres = 0;
  let totalExpenditure = 0;

  let totalValidDistance = 0;
  let totalValidLitres = 0;
  let validIntervalCount = 0;

  let bestL100km: number | null = null;
  let worstL100km: number | null = null;
  let latestL100km: number | null = null;

  // Total litres and expenditure across all records
  for (const r of records) {
    totalLitres += r.litres || 0;
    totalExpenditure += r.totalAmount || 0;
  }

  // To find latest, iterate from end of records
  for (let i = records.length - 1; i >= 0; i--) {
    if (records[i].calculatedEconomyL100km !== null && records[i].calculatedEconomyL100km !== undefined) {
      latestL100km = records[i].calculatedEconomyL100km;
      break;
    }
  }

  // Aggregate over valid full tank intervals
  for (const r of records) {
    if (
      r.intervalStatus === 'valid_full' &&
      r.calculatedEconomyL100km !== null &&
      r.calculatedEconomyL100km !== undefined &&
      r.distanceSinceLastValidFill !== null &&
      r.litresAttributedToInterval !== null
    ) {
      validIntervalCount++;
      totalValidDistance += r.distanceSinceLastValidFill;
      totalValidLitres += r.litresAttributedToInterval;

      if (bestL100km === null || r.calculatedEconomyL100km < bestL100km) {
        bestL100km = r.calculatedEconomyL100km;
      }
      if (worstL100km === null || r.calculatedEconomyL100km > worstL100km) {
        worstL100km = r.calculatedEconomyL100km;
      }
    }
  }

  // Aggregate economy = (total litres / total distance) * 100
  let averageL100km: number | null = null;
  if (totalValidDistance > 0 && totalValidLitres > 0) {
    averageL100km = Number(((totalValidLitres / totalValidDistance) * 100).toFixed(2));
  }

  // Total distance travelled between min and max odometer in the set
  let totalDistanceTravelled = 0;
  if (records.length > 1) {
    const odoms = records.map((r) => r.odometer).filter((o) => typeof o === 'number' && !isNaN(o));
    if (odoms.length > 1) {
      const minOdom = Math.min(...odoms);
      const maxOdom = Math.max(...odoms);
      totalDistanceTravelled = Math.max(0, maxOdom - minOdom);
    }
  }

  return {
    totalLitres: Number(totalLitres.toFixed(2)),
    totalExpenditure: Number(totalExpenditure.toFixed(2)),
    totalDistanceTravelled,
    averageL100km,
    bestL100km,
    worstL100km,
    latestL100km,
    validIntervalCount,
  };
}
