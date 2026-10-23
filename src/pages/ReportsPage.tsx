import { useState } from 'react';
import {
  BarChart3,
  Download,
  TrendingUp,
  PieChart,
  DollarSign,
} from 'lucide-react';
import type { FuelRecord, MaintenanceRecord, ExpenseRecord } from '../types';
import { recalculateFuelSeries, calculateFuelStats } from '../utils/fuelCalculations';
import { buildUnifiedLedger, calculateExpenseBreakdown, calculateCostPerKm } from '../utils/ledger';
import { formatCurrency, formatDate } from '../utils/formatters';
import { downloadFile } from '../utils/csv';
import { StatCard } from '../components/StatCard';

interface ReportsPageProps {
  fuelRecords: FuelRecord[];
  maintenanceRecords: MaintenanceRecord[];
  expenses: ExpenseRecord[];
  currency: string;
  vehicleName?: string;
  currentOdometer?: number;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  fuelRecords,
  maintenanceRecords,
  expenses,
  currency,
  vehicleName = 'Primary Vehicle',
}) => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Recalculate
  const fuelSeries = recalculateFuelSeries(fuelRecords);
  const fullLedger = buildUnifiedLedger(fuelRecords, maintenanceRecords, expenses, currency);

  // Filter by custom range if set
  const filteredLedger = fullLedger.filter((item) => {
    if (startDate && item.date < startDate) return false;
    if (endDate && item.date > endDate + 'T23:59:59') return false;
    return true;
  });

  const filteredFuel = fuelSeries.filter((r) => {
    if (startDate && r.date < startDate) return false;
    if (endDate && r.date > endDate + 'T23:59:59') return false;
    return true;
  });

  const filteredMaint = maintenanceRecords.filter((r) => {
    if (startDate && r.date < startDate) return false;
    if (endDate && r.date > endDate) return false;
    return true;
  });

  const fuelStats = calculateFuelStats(filteredFuel);
  const expenseBreakdown = calculateExpenseBreakdown(filteredLedger);
  const costPerKm = calculateCostPerKm(filteredLedger);

  // Monthly expenditure aggregation
  const monthlyTotals: Record<string, { fuel: number; maintenance: number; other: number; total: number }> = {};
  for (const item of filteredLedger) {
    const monthKey = item.date.slice(0, 7); // YYYY-MM
    if (!monthlyTotals[monthKey]) {
      monthlyTotals[monthKey] = { fuel: 0, maintenance: 0, other: 0, total: 0 };
    }
    const amt = item.amount || 0;
    monthlyTotals[monthKey].total += amt;
    if (item.recordType === 'fuel') {
      monthlyTotals[monthKey].fuel += amt;
    } else if (item.recordType === 'maintenance') {
      monthlyTotals[monthKey].maintenance += amt;
    } else {
      monthlyTotals[monthKey].other += amt;
    }
  }

  const sortedMonths = Object.keys(monthlyTotals).sort();

  // Category breakdown sorted
  const sortedCategories = Object.entries(expenseBreakdown.byCategory).sort((a, b) => b[1] - a[1]);

  // Highest cost transactions (top 5)
  const topTransactions = [...filteredLedger].sort((a, b) => b.amount - a.amount).slice(0, 5);

  // Export report as CSV
  const handleExportReportCSV = () => {
    const rows = [
      ['OCTANE — Smart Car Wallet Financial Report'],
      [`Vehicle: ${vehicleName}`],
      [`Date Range: ${startDate || 'All Time'} to ${endDate || 'Present'}`],
      [`Currency: ${currency}`],
      [''],
      ['--- Executive Summary ---'],
      [`Total Recorded Spend: ${expenseBreakdown.total} ${currency}`],
      [`Total Fuel Spend: ${expenseBreakdown.fuelTotal} ${currency}`],
      [`Total Maintenance Spend: ${expenseBreakdown.maintenanceTotal} ${currency}`],
      [`Total Other Running: ${expenseBreakdown.otherRunningTotal} ${currency}`],
      [`Total Ownership Costs: ${expenseBreakdown.ownershipTotal} ${currency}`],
      [`Average Fuel Economy: ${fuelStats.averageL100km ?? 'N/A'} L/100km`],
      [`Operating Cost Per KM: ${costPerKm.operatingCostPerKm ?? 'N/A'} ${currency}/km`],
      [''],
      ['--- Monthly Breakdown ---'],
      ['Month', 'Fuel', 'Maintenance', 'Other', 'Total'],
      ...sortedMonths.map((m) => [
        m,
        monthlyTotals[m].fuel.toFixed(2),
        monthlyTotals[m].maintenance.toFixed(2),
        monthlyTotals[m].other.toFixed(2),
        monthlyTotals[m].total.toFixed(2),
      ]),
      [''],
      ['--- Category Spending ---'],
      ['Category', 'Amount'],
      ...sortedCategories.map(([cat, amt]) => [cat, amt.toFixed(2)]),
    ];

    const csvContent = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadFile(csvContent, `octane_analytics_report_${new Date().toISOString().split('T')[0]}.csv`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 text-left">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] border border-[var(--brand-badge-border)]">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-[var(--text-primary)]">Reports & Fleet Analytics</h1>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Aggregated L/100 km, monthly expenditure trends, and cost-per-km
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Custom Date Range Filter */}
          <div className="flex items-center gap-2 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] p-1.5 rounded-2xl">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent text-xs text-[var(--text-primary)] px-2 py-1 focus:outline-none"
              placeholder="From"
            />
            <span className="text-[var(--text-secondary)] text-xs">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent text-xs text-[var(--text-primary)] px-2 py-1 focus:outline-none"
              placeholder="To"
            />
          </div>

          <button
            onClick={handleExportReportCSV}
            className="btn-brand-primary px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 touch-target shadow-lg shadow-[var(--brand-glow)]"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span>Export Report CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Total Spend"
          value={expenseBreakdown.total.toLocaleString()}
          unit={currency}
          subtext="Selected date range"
          accentColor="emerald"
          highlight={true}
        />
        <StatCard
          label="Period L/100 km"
          value={fuelStats.averageL100km !== null ? fuelStats.averageL100km : 'N/A'}
          unit={fuelStats.averageL100km !== null ? 'L/100km' : ''}
          subtext="Weighted distance aggregate"
          accentColor="cyan"
        />
        <StatCard
          label="Cost Per KM"
          value={costPerKm.operatingCostPerKm !== null ? costPerKm.operatingCostPerKm : 'N/A'}
          unit={costPerKm.operatingCostPerKm !== null ? `${currency}/km` : ''}
          subtext={
            costPerKm.distanceKm > 0
              ? `${costPerKm.distanceKm.toLocaleString()} km interval`
              : 'Need 2+ odometers'
          }
          accentColor="sky"
        />
        <StatCard
          label="Fuel Expenditure"
          value={expenseBreakdown.fuelTotal.toLocaleString()}
          unit={currency}
          subtext={`${((expenseBreakdown.fuelTotal / (expenseBreakdown.total || 1)) * 100).toFixed(0)}% of total`}
          accentColor="cyan"
        />
        <StatCard
          label="Maintenance Spend"
          value={expenseBreakdown.maintenanceTotal.toLocaleString()}
          unit={currency}
          subtext={`${filteredMaint.length} service records`}
          accentColor="blue"
        />
        <StatCard
          label="Other Expenses"
          value={(expenseBreakdown.otherRunningTotal + expenseBreakdown.ownershipTotal).toLocaleString()}
          unit={currency}
          subtext="Wash, toll, tax, insurance"
          accentColor="slate"
        />
      </div>

      {/* Monthly Expenditure Trend Visualizer */}
      <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-500" /> Monthly Spending Trends ({currency})
          </h2>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-[var(--brand-primary)]">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--brand-primary)]" /> Fuel
            </span>
            <span className="flex items-center gap-1.5 text-sky-500">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Maintenance
            </span>
            <span className="flex items-center gap-1.5 text-emerald-500">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Other
            </span>
          </div>
        </div>

        {sortedMonths.length === 0 ? (
          <div className="py-12 text-center text-[var(--text-muted)] text-sm">
            No spending records recorded for this date range.
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            <div className="flex items-end gap-3 h-52 border-b border-l border-[var(--border-subtle)] p-2 overflow-x-auto">
              {sortedMonths.map((m) => {
                const data = monthlyTotals[m];
                const maxVal = Math.max(...sortedMonths.map((x) => monthlyTotals[x].total), 1);
                const heightPercent = Math.min(100, Math.max(12, (data.total / maxVal) * 100));

                return (
                  <div
                    key={m}
                    className="flex-1 min-w-[56px] max-w-[80px] flex flex-col items-center justify-end h-full group"
                  >
                    <span className="text-[10px] font-mono font-bold text-[var(--text-primary)] opacity-80 group-hover:opacity-100 mb-1">
                      {data.total.toLocaleString()}
                    </span>
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className="w-full bg-gradient-to-t from-emerald-600 via-sky-500 to-[var(--brand-primary)] rounded-t-lg group-hover:brightness-110 transition-all shadow-md shadow-[var(--brand-glow)]"
                    />
                    <span className="text-[10px] text-[var(--text-secondary)] mt-2 font-mono">{m}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Grid: Category Breakdown & Highest Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
          <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <PieChart className="w-5 h-5 text-sky-500" /> Spending by Category
          </h2>

          <div className="space-y-2.5 pt-1">
            {sortedCategories.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No categories to display.</p>
            ) : (
              sortedCategories.map(([category, amount]) => {
                const pct = expenseBreakdown.total > 0 ? (amount / expenseBreakdown.total) * 100 : 0;
                return (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-[var(--text-primary)]">{category}</span>
                      <span className="font-mono text-[var(--text-primary)]">
                        {formatCurrency(amount, currency)} ({pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[var(--bg-subsurface)] overflow-hidden border border-[var(--border-subtle)]">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-[var(--brand-primary)] rounded-full"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Highest Transactions */}
        <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
          <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[var(--brand-primary)]" /> Highest-Cost Transactions
          </h2>

          <div className="space-y-3 pt-1">
            {topTransactions.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No transactions recorded yet.</p>
            ) : (
              topTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[var(--text-primary)] truncate">{tx.description}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-bold uppercase">
                        {tx.recordType}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      {formatDate(tx.date)} {tx.vendor ? `• ${tx.vendor}` : ''}
                    </div>
                  </div>
                  <div className="font-mono font-bold text-base text-[var(--brand-primary)] whitespace-nowrap">
                    {formatCurrency(tx.amount, currency)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
