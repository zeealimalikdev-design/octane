import React from 'react';
import {
  Fuel,
  Wrench,
  Receipt,
  AlertTriangle,
  PlusCircle,
  CheckCircle,
} from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { OctaneLogo } from '../components/OctaneLogo';
import type {
  Vehicle,
  FuelRecord,
  MaintenanceRecord,
  ExpenseRecord,
  ReportingPeriod,
} from '../types';
import { recalculateFuelSeries, calculateFuelStats } from '../utils/fuelCalculations';
import { buildUnifiedLedger, calculateExpenseBreakdown } from '../utils/ledger';
import { evaluateServiceReminders } from '../utils/reminders';
import { formatOdometer, formatDate } from '../utils/formatters';

interface DashboardPageProps {
  vehicle: Vehicle | null;
  fuelRecords: FuelRecord[];
  maintenanceRecords: MaintenanceRecord[];
  expenses: ExpenseRecord[];
  currency: string;
  period: ReportingPeriod;
  onPeriodChange: (p: ReportingPeriod) => void;
  onOpenQuickAdd: () => void;
  onNavigate: (tab: any) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  vehicle,
  fuelRecords,
  maintenanceRecords,
  expenses,
  currency,
  period,
  onPeriodChange,
  onOpenQuickAdd,
  onNavigate,
}) => {
  // Helper to filter records by period
  const filterByPeriod = (dateStr: string) => {
    if (period === 'all_time') return true;
    const d = new Date(dateStr);
    const now = new Date();
    if (isNaN(d.getTime())) return true;

    if (period === 'this_month') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }
    if (period === 'this_year') {
      return d.getFullYear() === now.getFullYear();
    }
    if (period === 'last_3_months') {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(now.getMonth() - 3);
      return d >= threeMonthsAgo;
    }
    if (period === 'last_6_months') {
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(now.getMonth() - 6);
      return d >= sixMonthsAgo;
    }
    return true;
  };

  const periodFuelRecords = fuelRecords.filter((r) => filterByPeriod(r.date));

  // Fuel Calculations
  const calculatedFuelSeries = recalculateFuelSeries(fuelRecords);
  const periodCalculatedSeries = calculatedFuelSeries.filter((r) => filterByPeriod(r.date));
  const fuelStats = calculateFuelStats(periodCalculatedSeries);

  // Unified Ledger
  const fullLedger = buildUnifiedLedger(fuelRecords, maintenanceRecords, expenses, currency);
  const periodLedger = fullLedger.filter((item) => filterByPeriod(item.date));
  const periodBreakdown = calculateExpenseBreakdown(periodLedger);

  // Current year totals
  const now = new Date();
  const thisYearLedger = fullLedger.filter((item) => {
    const d = new Date(item.date);
    return d.getFullYear() === now.getFullYear();
  });
  const thisYearBreakdown = calculateExpenseBreakdown(thisYearLedger);

  // This month maintenance total
  const thisMonthMaintLedger = fullLedger.filter((item) => {
    const d = new Date(item.date);
    return (
      item.recordType === 'maintenance' &&
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth()
    );
  });
  const thisMonthMaintTotal = thisMonthMaintLedger.reduce((sum, i) => sum + i.amount, 0);

  // Maintenance Reminders
  const currentOdometer = vehicle?.currentOdometer || 0;
  const reminders = evaluateServiceReminders(maintenanceRecords, currentOdometer);

  // Most recent records
  const latestFuel = fuelRecords.length > 0 ? [...fuelRecords].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0] : null;
  const latestMaint = maintenanceRecords.length > 0 ? [...maintenanceRecords].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0] : null;

  const periods: { id: ReportingPeriod; label: string }[] = [
    { id: 'this_month', label: 'This Month' },
    { id: 'last_3_months', label: 'Last 3 Months' },
    { id: 'last_6_months', label: 'Last 6 Months' },
    { id: 'this_year', label: 'This Year' },
    { id: 'all_time', label: 'All Time' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Bar: Vehicle Badge & Period Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 md:p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] transition-colors">
        <div className="flex items-center gap-4 min-w-0">
          {vehicle?.vehicleImage ? (
            <img
              src={vehicle.vehicleImage}
              alt="Vehicle"
              className="w-16 h-16 md:w-20 md:h-20 shrink-0 rounded-2xl object-cover border border-[var(--brand-badge-border)]"
            />
          ) : (
            <div className="w-16 h-16 md:w-20 md:h-20 shrink-0 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--brand-badge-border)] flex items-center justify-center p-2">
              <OctaneLogo size={46} animated={true} />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl md:text-2xl font-black leading-tight text-[var(--text-primary)] break-words">
                {vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : 'Welcome to OCTANE'}
              </h1>
              {vehicle?.registration && (
                <span className="px-2.5 py-0.5 rounded-lg bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] font-mono text-xs font-bold border border-[var(--brand-badge-border)]">
                  {vehicle.registration}
                </span>
              )}
              {vehicle?.fuelType && (
                <span className="px-2 py-0.5 rounded-lg bg-[var(--bg-subsurface)] text-[var(--text-secondary)] text-xs uppercase font-semibold border border-[var(--border-subtle)]">
                  {vehicle.fuelType}
                </span>
              )}
            </div>
            <div className="flex items-center gap-4 mt-1.5 text-xs md:text-sm text-[var(--text-secondary)] flex-wrap">
              <span>Odometer: <strong className="text-[var(--text-primary)] font-mono">{formatOdometer(currentOdometer)}</strong></span>
              <span>Last Fuel: <strong className="text-[var(--text-primary)]">{latestFuel ? formatDate(latestFuel.date) : 'None'}</strong></span>
              <span>Last Service: <strong className="text-[var(--text-primary)]">{latestMaint ? formatDate(latestMaint.date) : 'None'}</strong></span>
            </div>
          </div>
        </div>

        {/* Period Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 no-scrollbar">
          {periods.map((p) => (
            <button
              key={p.id}
              onClick={() => onPeriodChange(p.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap touch-target transition-all ${
                period === p.id
                  ? 'bg-[var(--brand-primary)] text-[var(--brand-btn-text)] shadow-md shadow-[var(--brand-glow)]'
                  : 'bg-[var(--bg-subsurface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Reminders Banner (if any overdue or upcoming) */}
      {reminders.allActive.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-500 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-amber-500">
                {reminders.overdue.length > 0
                  ? `${reminders.overdue.length} Service(s) Overdue!`
                  : `${reminders.upcoming.length} Upcoming Maintenance Reminder(s)`}
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                {reminders.allActive[0].category}: {reminders.allActive[0].description}
                {reminders.allActive[0].kmRemaining !== undefined && ` (${reminders.allActive[0].kmRemaining} km remaining)`}
                {reminders.allActive[0].daysRemaining !== undefined && ` (${reminders.allActive[0].daysRemaining} days remaining)`}
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigate('maintenance')}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold touch-target whitespace-nowrap"
          >
            View Reminders
          </button>
        </div>
      )}

      {/* Empty State when no vehicle or records exist */}
      {!vehicle && (
        <div className="p-8 md:p-12 rounded-3xl bg-[var(--bg-surface)] border border-[var(--brand-badge-border)] text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] mx-auto flex items-center justify-center p-2">
            <OctaneLogo size={48} />
          </div>
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">No Vehicle Profile Configured</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Set up your car profile to begin tracking fuel purchases, accurate L/100 km economy, maintenance schedules, and running expenses.
          </p>
          <button
            onClick={() => onNavigate('car')}
            className="btn-brand-primary px-6 py-3 rounded-xl font-extrabold text-sm touch-target"
          >
            Configure My Car Profile
          </button>
        </div>
      )}

      {/* Section 1: Fuel & Economy Statistics */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2">
            <Fuel className="w-5 h-5 text-[var(--brand-primary)]" />
            <h2 className="text-base font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Fuel Economy & Mileage
            </h2>
          </div>
          <button
            onClick={() => onNavigate('fuel')}
            className="text-xs font-bold text-[var(--brand-primary)] hover:underline"
          >
            View Fuel Log →
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <StatCard
            label="Latest L/100 km"
            value={fuelStats.latestL100km !== null ? fuelStats.latestL100km : 'N/A'}
            unit={fuelStats.latestL100km !== null ? 'L/100km' : ''}
            subtext="From latest full tank"
            accentColor="cyan"
            highlight={true}
          />
          <StatCard
            label="Average Economy"
            value={fuelStats.averageL100km !== null ? fuelStats.averageL100km : 'N/A'}
            unit={fuelStats.averageL100km !== null ? 'L/100km' : ''}
            subtext={`Across ${fuelStats.validIntervalCount} valid tank intervals`}
            accentColor="blue"
          />
          <StatCard
            label="Best Economy"
            value={fuelStats.bestL100km !== null ? fuelStats.bestL100km : 'N/A'}
            unit={fuelStats.bestL100km !== null ? 'L/100km' : ''}
            subtext="Most efficient interval"
            accentColor="emerald"
          />
          <StatCard
            label="Worst Economy"
            value={fuelStats.worstL100km !== null ? fuelStats.worstL100km : 'N/A'}
            unit={fuelStats.worstL100km !== null ? 'L/100km' : ''}
            subtext="Heavy traffic/high load"
            accentColor="rose"
          />
          <StatCard
            label="Total Litres"
            value={fuelStats.totalLitres.toLocaleString()}
            unit="L"
            subtext={`${periodFuelRecords.length} purchases in period`}
            accentColor="slate"
          />
          <StatCard
            label="Fuel Spent"
            value={fuelStats.totalExpenditure.toLocaleString()}
            unit={currency}
            subtext="Authoritative fuel total"
            accentColor="cyan"
          />
        </div>
      </div>

      {/* Section 2: Expense Ledger Summary */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-500" />
            <h2 className="text-base font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Vehicle Expense Overview
            </h2>
          </div>
          <button
            onClick={() => onNavigate('expenses')}
            className="text-xs font-bold text-emerald-500 hover:text-emerald-400"
          >
            View Full Ledger →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <StatCard
            label="Period Total Expenses"
            value={periodBreakdown.total.toLocaleString()}
            unit={currency}
            subtext={`All sources in ${periods.find((p) => p.id === period)?.label}`}
            accentColor="emerald"
            highlight={true}
          />
          <StatCard
            label="Fuel Expenses"
            value={periodBreakdown.fuelTotal.toLocaleString()}
            unit={currency}
            subtext={`${((periodBreakdown.fuelTotal / (periodBreakdown.total || 1)) * 100).toFixed(0)}% of period spending`}
            accentColor="cyan"
          />
          <StatCard
            label="Maintenance & Repairs"
            value={periodBreakdown.maintenanceTotal.toLocaleString()}
            unit={currency}
            subtext={`This month: ${thisMonthMaintTotal.toLocaleString()} ${currency}`}
            accentColor="blue"
          />
          <StatCard
            label="Year-To-Date Total"
            value={thisYearBreakdown.total.toLocaleString()}
            unit={currency}
            subtext={`Entire year ${now.getFullYear()}`}
            accentColor="slate"
          />
        </div>
      </div>

      {/* Section 3: Infotainment Quick Actions & Calculation Note */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <div
          onClick={onOpenQuickAdd}
          className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-[var(--brand-badge-bg)] to-sky-500/10 border border-[var(--brand-badge-border)] hover:border-[var(--brand-primary)] cursor-pointer transition-all flex items-center justify-between gap-3 touch-target min-w-0 shadow-md shadow-black/10 hover:shadow-[var(--brand-glow)]"
        >
          <div className="min-w-0">
            <div className="text-base sm:text-lg font-black leading-snug text-[var(--brand-primary)]">+ Quick Record</div>
            <p className="text-xs leading-snug text-[var(--text-secondary)]">Log fuel, service, or expense in seconds</p>
          </div>
          <div className="btn-brand-primary p-3 rounded-2xl shrink-0">
            <PlusCircle className="w-6 h-6" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('maintenance')}
          className="p-4 sm:p-5 rounded-3xl bg-[var(--bg-surface)] border border-sky-500/30 hover:border-sky-500 cursor-pointer transition-all flex items-center justify-between gap-3 touch-target min-w-0"
        >
          <div className="min-w-0">
            <div className="text-base sm:text-lg font-bold leading-snug text-sky-500">Service Reminders</div>
            <p className="text-xs leading-snug text-[var(--text-secondary)]">
              {reminders.allActive.length > 0
                ? `${reminders.allActive.length} active service notifications`
                : 'All scheduled services up to date'}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/20 shrink-0">
            <Wrench className="w-6 h-6" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('import_export')}
          className="p-4 sm:p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] cursor-pointer transition-all flex items-center justify-between gap-3 touch-target min-w-0"
        >
          <div className="min-w-0">
            <div className="text-base sm:text-lg font-bold leading-snug text-[var(--text-primary)]">Backup & Restore</div>
            <p className="text-xs leading-snug text-[var(--text-secondary)]">Export JSON full backup or CSV templates</p>
          </div>
          <div className="p-3 rounded-2xl bg-[var(--bg-subsurface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] shrink-0">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Disclaimers & Calculation Logic Notice */}
      <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
        <strong className="text-[var(--text-primary)]">Calculation Transparency:</strong> Fuel economy values are calculated estimates based on user-entered full-tank intervals and odometer readings, not real-time engine ECU sensor telemetry. Partial fill-up volumes accumulate automatically until the next full tank is recorded.
      </div>
    </div>
  );
};
