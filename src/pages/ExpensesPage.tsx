import React, { useState } from 'react';
import {
  Receipt,
  Plus,
  Search,
  Fuel,
  Wrench,
  Trash2,
  Edit2,
  Info,
} from 'lucide-react';
import type {
  FuelRecord,
  MaintenanceRecord,
  ExpenseRecord,
  UnifiedLedgerItem,
  ReportingPeriod,
} from '../types';
import { buildUnifiedLedger, calculateExpenseBreakdown, calculateCostPerKm } from '../utils/ledger';
import { formatCurrency, formatDate } from '../utils/formatters';
import { StatCard } from '../components/StatCard';

interface ExpensesPageProps {
  fuelRecords: FuelRecord[];
  maintenanceRecords: MaintenanceRecord[];
  expenses: ExpenseRecord[];
  currency: string;
  onAddExpense: () => void;
  onEditExpense: (record: ExpenseRecord) => void;
  onDeleteExpense: (id: string) => void;
  onEditFuel: (record: FuelRecord) => void;
  onEditMaintenance: (record: MaintenanceRecord) => void;
}

export const ExpensesPage: React.FC<ExpensesPageProps> = ({
  fuelRecords,
  maintenanceRecords,
  expenses,
  currency,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onEditFuel,
  onEditMaintenance,
}) => {
  const [period, setPeriod] = useState<ReportingPeriod>('all_time');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecordType, setSelectedRecordType] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [minAmount, setMinAmount] = useState<string>('');
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'category' | 'odometer'>('date');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // Build unified, deduplicated ledger
  const fullLedger = buildUnifiedLedger(fuelRecords, maintenanceRecords, expenses, currency);

  // Period filtering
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

  const periodLedger = fullLedger.filter((item) => filterByPeriod(item.date));
  const breakdown = calculateExpenseBreakdown(periodLedger);
  const costPerKm = calculateCostPerKm(periodLedger);

  // Categories in period
  const categories = Array.from(new Set(fullLedger.map((i) => i.category)));

  // Detailed filters
  const filtered = periodLedger.filter((item) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchDesc = item.description.toLowerCase().includes(q);
      const matchCat = item.category.toLowerCase().includes(q);
      const matchVendor = item.vendor?.toLowerCase().includes(q);
      const matchRef = item.receiptRef?.toLowerCase().includes(q);
      if (!matchDesc && !matchCat && !matchVendor && !matchRef) return false;
    }

    if (selectedRecordType !== 'all' && item.recordType !== selectedRecordType) {
      return false;
    }

    if (selectedCategory !== 'all' && item.category !== selectedCategory) {
      return false;
    }

    const min = parseFloat(minAmount);
    if (!isNaN(min) && item.amount < min) return false;

    const max = parseFloat(maxAmount);
    if (!isNaN(max) && item.amount > max) return false;

    return true;
  });

  // Sort
  filtered.sort((a, b) => {
    let comp = 0;
    if (sortBy === 'date') {
      comp = new Date(a.date).getTime() - new Date(b.date).getTime();
    } else if (sortBy === 'amount') {
      comp = a.amount - b.amount;
    } else if (sortBy === 'category') {
      comp = a.category.localeCompare(b.category);
    } else {
      comp = (a.odometer || 0) - (b.odometer || 0);
    }
    return sortOrder === 'desc' ? -comp : comp;
  });

  const handleEditClick = (item: UnifiedLedgerItem) => {
    if (item.recordType === 'standalone') {
      const exp = expenses.find((e) => e.id === item.sourceId);
      if (exp) onEditExpense(exp);
    } else if (item.recordType === 'fuel') {
      const f = fuelRecords.find((r) => r.id === item.sourceId);
      if (f) onEditFuel(f);
    } else if (item.recordType === 'maintenance') {
      const m = maintenanceRecords.find((r) => r.id === item.sourceId);
      if (m) onEditMaintenance(m);
    }
  };

  const handleDeleteClick = (item: UnifiedLedgerItem) => {
    if (item.recordType === 'standalone') {
      onDeleteExpense(item.sourceId);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 text-left">
      {/* Header & Main Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-[var(--text-primary)]">Unified Expense Ledger</h1>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Authoritative fuel, service & standalone costs without double counting
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Period selector */}
          <div className="flex items-center p-1 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)]">
            {(['this_month', 'last_3_months', 'this_year', 'all_time'] as ReportingPeriod[]).map(
              (p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold touch-target transition-all ${
                    period === p
                      ? 'bg-emerald-500 text-black shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {p === 'this_month'
                    ? 'Month'
                    : p === 'last_3_months'
                    ? '3 Mo'
                    : p === 'this_year'
                    ? 'Year'
                    : 'All'}
                </button>
              )
            )}
          </div>

          <button
            onClick={onAddExpense}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm flex items-center gap-2 touch-target shadow-lg shadow-emerald-500/20"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>+ Add Expense</span>
          </button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Total Spending"
          value={breakdown.total.toLocaleString()}
          unit={currency}
          subtext="Combined authoritative ledger"
          accentColor="emerald"
          highlight={true}
        />
        <StatCard
          label="Fuel Costs"
          value={breakdown.fuelTotal.toLocaleString()}
          unit={currency}
          subtext="Direct fuel fill-ups"
          accentColor="amber"
        />
        <StatCard
          label="Maintenance Costs"
          value={breakdown.maintenanceTotal.toLocaleString()}
          unit={currency}
          subtext="Repairs & scheduled service"
          accentColor="blue"
        />
        <StatCard
          label="Other Running"
          value={breakdown.otherRunningTotal.toLocaleString()}
          unit={currency}
          subtext="Wash, parking, tolls"
          accentColor="slate"
        />
        <StatCard
          label="Ownership & Admin"
          value={breakdown.ownershipTotal.toLocaleString()}
          unit={currency}
          subtext="Insurance, taxes, fees"
          accentColor="slate"
        />
        <StatCard
          label="Cost Per Kilometre"
          value={
            costPerKm.operatingCostPerKm !== null
              ? costPerKm.operatingCostPerKm
              : 'Insufficient mileage'
          }
          unit={costPerKm.operatingCostPerKm !== null ? `${currency}/km` : ''}
          subtext={
            costPerKm.distanceKm > 0
              ? `Over ${costPerKm.distanceKm.toLocaleString()} km`
              : 'Need 2+ odometer readings'
          }
          accentColor="emerald"
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search description, vendor, ref..."
              className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <select
              value={selectedRecordType}
              onChange={(e) => setSelectedRecordType(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">All Record Types</option>
              <option value="fuel">Fuel Only</option>
              <option value="maintenance">Maintenance Only</option>
              <option value="standalone">Standalone Expenses Only</option>
            </select>
          </div>

          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="number"
              placeholder="Min"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              className="w-1/2 px-2.5 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs font-mono focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="number"
              placeholder="Max"
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value)}
              className="w-1/2 px-2.5 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs font-mono focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'date' | 'amount' | 'category' | 'odometer')
              }
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-emerald-500 focus:outline-none"
            >
              <option value="date">Sort Date</option>
              <option value="amount">Sort Amount</option>
              <option value="category">Sort Category</option>
              <option value="odometer">Sort Odometer</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              className="px-3 py-2.5 rounded-xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-bold touch-target whitespace-nowrap"
            >
              {sortOrder === 'desc' ? '↓' : '↑'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Ledger Table */}
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden shadow-xl">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-secondary)] space-y-3">
            <Receipt className="w-12 h-12 text-[var(--text-muted)] mx-auto" />
            <div className="text-lg font-bold text-[var(--text-primary)]">No Expenses Found</div>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              {fullLedger.length === 0
                ? 'Your unified ledger will automatically compile fuel, service, and standalone car costs.'
                : 'No transactions match your current filters.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[750px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subsurface)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)] font-bold">
                  <th className="py-4 px-4">Date</th>
                  <th className="py-4 px-4">Category</th>
                  <th className="py-4 px-4">Description & Vendor</th>
                  <th className="py-4 px-4">Odometer</th>
                  <th className="py-4 px-4">Amount</th>
                  <th className="py-4 px-4">Record Type</th>
                  <th className="py-4 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm font-medium">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[var(--bg-elevated)] transition-colors group">
                    <td className="py-3.5 px-4 text-[var(--text-primary)] font-bold whitespace-nowrap">
                      {formatDate(item.date)}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-xl bg-[var(--bg-subsurface)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-bold">
                        {item.category}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[var(--text-primary)]">{item.description}</div>
                      <div className="text-xs text-[var(--text-secondary)] flex items-center gap-2 mt-0.5">
                        {item.vendor && <span>Vendor: {item.vendor}</span>}
                        {item.receiptRef && <span>• Ref: {item.receiptRef}</span>}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[var(--text-secondary)] text-sm whitespace-nowrap">
                      {item.odometer ? `${item.odometer.toLocaleString()} km` : '—'}
                    </td>

                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-500 text-base whitespace-nowrap">
                      {formatCurrency(item.amount, currency)}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${
                          item.recordType === 'fuel'
                            ? 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                            : item.recordType === 'maintenance'
                            ? 'bg-sky-500/15 text-sky-500 border border-sky-500/30'
                            : 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                        }`}
                      >
                        {item.recordType === 'fuel' && <Fuel className="w-3.5 h-3.5" />}
                        {item.recordType === 'maintenance' && <Wrench className="w-3.5 h-3.5" />}
                        {item.recordType === 'standalone' && <Receipt className="w-3.5 h-3.5" />}
                        <span>{item.recordType}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEditClick(item)}
                          className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-subsurface)] touch-target flex items-center justify-center transition-colors"
                          title="Edit transaction"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {item.recordType === 'standalone' && (
                          <button
                            onClick={() => handleDeleteClick(item)}
                            className="p-2 text-[var(--text-secondary)] hover:text-rose-500 rounded-lg hover:bg-[var(--bg-subsurface)] touch-target flex items-center justify-center transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Double Counting Guarantee Disclaimer */}
      <div className="p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-start gap-3.5">
        <Info className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed space-y-1">
          <strong className="text-[var(--text-primary)]">Zero Double-Counting Architecture:</strong>
          <p>
            Fuel purchases and maintenance logs are authoritative financial records. OCTANE’s unified ledger automatically synchronizes them alongside general expenses (car washes, tolls, parking) without ever duplicating transactions or totals.
          </p>
        </div>
      </div>
    </div>
  );
};
