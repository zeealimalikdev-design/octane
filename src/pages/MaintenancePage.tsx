import { useState } from 'react';
import {
  Wrench,
  Plus,
  Search,
  Clock,
  AlertTriangle,
  Bell,
  Trash2,
  Edit2,
  List,
  GitCommit,
} from 'lucide-react';
import type { MaintenanceRecord } from '../types';
import { evaluateServiceReminders } from '../utils/reminders';
import { formatCurrency, formatDate } from '../utils/formatters';
import { StatCard } from '../components/StatCard';

interface MaintenancePageProps {
  records: MaintenanceRecord[];
  currentOdometer: number;
  currency: string;
  onAddMaintenance: () => void;
  onEditMaintenance: (record: MaintenanceRecord) => void;
  onDeleteMaintenance: (id: string) => void;
}

export const MaintenancePage: React.FC<MaintenancePageProps> = ({
  records,
  currentOdometer,
  currency,
  onAddMaintenance,
  onEditMaintenance,
  onDeleteMaintenance,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'odometer' | 'cost'>('date');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // Reminders
  const reminders = evaluateServiceReminders(records, currentOdometer);

  // Categories
  const categories = Array.from(
    new Set(records.map((r) => r.category).filter((c): c is string => Boolean(c)))
  );

  // Filtered records
  const filtered = records.filter((r) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchDesc = r.description.toLowerCase().includes(q);
      const matchCat = r.category.toLowerCase().includes(q);
      const matchShop = r.workshop?.toLowerCase().includes(q);
      const matchParts = r.partsReplaced?.toLowerCase().includes(q);
      const matchOdo = String(r.odometer).includes(q);
      if (!matchDesc && !matchCat && !matchShop && !matchParts && !matchOdo) return false;
    }

    if (selectedCategory !== 'all' && r.category !== selectedCategory) {
      return false;
    }

    if (startDate && r.date < startDate) return false;
    if (endDate && r.date > endDate) return false;

    return true;
  });

  // Sort
  filtered.sort((a, b) => {
    let comp = 0;
    if (sortBy === 'date') {
      comp = new Date(a.date).getTime() - new Date(b.date).getTime();
    } else if (sortBy === 'odometer') {
      comp = a.odometer - b.odometer;
    } else {
      comp = a.totalCost - b.totalCost;
    }
    return sortOrder === 'desc' ? -comp : comp;
  });

  // Totals
  const totalCost = filtered.reduce((sum, r) => sum + r.totalCost, 0);
  const totalLabour = filtered.reduce((sum, r) => sum + (r.labourCost || 0), 0);
  const totalParts = filtered.reduce((sum, r) => sum + (r.partsCost || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 text-left">
      {/* Header & Main Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/20">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-[var(--text-primary)]">Maintenance & Repair Log</h1>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Service history, parts replaced, labour & next service reminders
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Switch List / Timeline */}
          <div className="flex items-center p-1 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)]">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 touch-target transition-all ${
                viewMode === 'list' ? 'bg-sky-500 text-black shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <List className="w-4 h-4" />
              <span>List</span>
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 touch-target transition-all ${
                viewMode === 'timeline' ? 'bg-sky-500 text-black shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <GitCommit className="w-4 h-4" />
              <span>Timeline</span>
            </button>
          </div>

          <button
            onClick={onAddMaintenance}
            className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-black font-extrabold text-sm flex items-center gap-2 touch-target shadow-lg shadow-sky-500/20"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>+ Add Service</span>
          </button>
        </div>
      </div>

      {/* Reminders Alert Box */}
      {(reminders.overdue.length > 0 || reminders.upcoming.length > 0) && (
        <div className="p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-500 flex items-center gap-2">
              <Bell className="w-4 h-4" /> Active Service Reminders
            </h2>
            <span className="text-xs text-[var(--text-secondary)]">Calculated from {currentOdometer.toLocaleString()} km</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Overdue */}
            {reminders.overdue.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3"
              >
                <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-rose-500 truncate">{r.category}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-600 font-bold uppercase">
                      OVERDUE
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-primary)] mt-1">{r.description}</p>
                  <div className="mt-2 text-xs font-mono font-bold text-rose-500 flex items-center gap-3">
                    {r.kmRemaining !== undefined && (
                      <span>{Math.abs(r.kmRemaining).toLocaleString()} km overdue</span>
                    )}
                    {r.daysRemaining !== undefined && (
                      <span>{Math.abs(r.daysRemaining)} days overdue</span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Upcoming */}
            {reminders.upcoming.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3"
              >
                <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-amber-500 truncate">{r.category}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-600 font-bold uppercase">
                      DUE SOON
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-primary)] mt-1">{r.description}</p>
                  <div className="mt-2 text-xs font-mono font-bold text-amber-500 flex items-center gap-3">
                    {r.kmRemaining !== undefined && (
                      <span>In {r.kmRemaining.toLocaleString()} km</span>
                    )}
                    {r.daysRemaining !== undefined && (
                      <span>In {r.daysRemaining} days</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total Maintenance Spend"
          value={totalCost.toLocaleString()}
          unit={currency}
          subtext={`${filtered.length} service records`}
          accentColor="sky"
          highlight={true}
        />
        <StatCard
          label="Parts Expenditure"
          value={totalParts.toLocaleString()}
          unit={currency}
          subtext="Replacement components"
          accentColor="emerald"
        />
        <StatCard
          label="Labour Charges"
          value={totalLabour.toLocaleString()}
          unit={currency}
          subtext="Mechanic & workshop fees"
          accentColor="amber"
        />
        <StatCard
          label="Active Reminders"
          value={reminders.allActive.length}
          subtext={`${reminders.overdue.length} overdue, ${reminders.upcoming.length} upcoming`}
          accentColor={reminders.overdue.length > 0 ? 'rose' : 'slate'}
        />
      </div>

      {/* Search and Filters */}
      <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search description, parts, shop..."
              className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-sky-500 focus:outline-none"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'date' | 'odometer' | 'cost')}
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-sky-500 focus:outline-none"
            >
              <option value="date">Sort by Date</option>
              <option value="odometer">Sort by Odometer</option>
              <option value="cost">Sort by Total Cost</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              className="px-3 py-2.5 rounded-xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-bold touch-target whitespace-nowrap"
            >
              {sortOrder === 'desc' ? 'Newest ↓' : 'Oldest ↑'}
            </button>
          </div>
        </div>
      </div>

      {/* Main List or Timeline View */}
      {viewMode === 'list' ? (
        <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden shadow-xl">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-[var(--text-secondary)] space-y-3">
              <Wrench className="w-12 h-12 text-[var(--text-muted)] mx-auto" />
              <div className="text-lg font-bold text-[var(--text-primary)]">No Maintenance Records Found</div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Keep an unbroken service history to protect vehicle resale value and track maintenance expenditure.
              </p>
              <button
                onClick={onAddMaintenance}
                className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-black text-xs font-bold touch-target"
              >
                + Add Service Record
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[750px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subsurface)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)] font-bold">
                    <th className="py-4 px-4">Date</th>
                    <th className="py-4 px-4">Odometer</th>
                    <th className="py-4 px-4">Category</th>
                    <th className="py-4 px-4">Description & Workshop</th>
                    <th className="py-4 px-4">Cost Breakdown</th>
                    <th className="py-4 px-4">Total Cost</th>
                    <th className="py-4 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm font-medium">
                  {filtered.map((record) => (
                    <tr key={record.id} className="hover:bg-[var(--bg-elevated)] transition-colors group">
                      <td className="py-3.5 px-4 text-[var(--text-primary)] font-bold">
                        {formatDate(record.date)}
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-primary)] text-base">
                        {record.odometer.toLocaleString()} km
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-500 text-xs font-bold">
                          {record.category}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[var(--text-primary)]">{record.description}</div>
                        <div className="text-xs text-[var(--text-secondary)] flex items-center gap-2 mt-0.5">
                          {record.workshop && <span>Shop: {record.workshop}</span>}
                          {record.partsReplaced && <span>• Parts: {record.partsReplaced}</span>}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs font-mono text-[var(--text-secondary)]">
                        <div>Labour: {formatCurrency(record.labourCost, currency)}</div>
                        <div>Parts: {formatCurrency(record.partsCost, currency)}</div>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-amber-500 text-base">
                        {formatCurrency(record.totalCost, currency)}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onEditMaintenance(record)}
                            className="p-2 text-[var(--text-secondary)] hover:text-sky-500 rounded-lg hover:bg-[var(--bg-subsurface)] touch-target flex items-center justify-center transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteMaintenance(record.id)}
                            className="p-2 text-[var(--text-secondary)] hover:text-rose-500 rounded-lg hover:bg-[var(--bg-subsurface)] touch-target flex items-center justify-center transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Timeline View */
        <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-3 sm:before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--border-subtle)]">
            {filtered.map((record) => (
              <div key={record.id} className="relative group">
                {/* Timeline node */}
                <div className="absolute -left-6 sm:-left-8 top-1 w-4 h-4 rounded-full bg-sky-500 border-4 border-[var(--bg-surface)] shadow-sm shadow-sky-500/50" />

                <div className="p-5 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                    <div className="flex items-center gap-3">
                      <span className="text-base font-bold text-[var(--text-primary)]">
                        {formatDate(record.date)}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-sky-500/10 text-sky-500 font-mono text-xs font-bold border border-sky-500/20">
                        {record.odometer.toLocaleString()} km
                      </span>
                      <span className="text-xs text-amber-500 font-bold">{record.category}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-amber-500 text-base">
                        {formatCurrency(record.totalCost, currency)}
                      </span>
                      <button
                        onClick={() => onEditMaintenance(record)}
                        className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-elevated)]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteMaintenance(record.id)}
                        className="p-1.5 text-[var(--text-secondary)] hover:text-rose-500 rounded-lg hover:bg-[var(--bg-elevated)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-[var(--text-primary)] font-medium">{record.description}</p>

                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
                    {record.workshop && <span>Workshop: <strong className="text-[var(--text-primary)]">{record.workshop}</strong></span>}
                    {record.partsReplaced && <span>Parts Replaced: <strong className="text-[var(--text-primary)]">{record.partsReplaced}</strong></span>}
                    {record.warrantyInfo && <span>Warranty: <strong className="text-[var(--text-primary)]">{record.warrantyInfo}</strong></span>}
                    {record.invoiceRef && <span>Invoice: <strong className="text-[var(--text-primary)]">{record.invoiceRef}</strong></span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
