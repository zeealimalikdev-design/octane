import { useState } from 'react';
import {
  Fuel,
  Plus,
  Search,
  BarChart2,
  Table as TableIcon,
  Trash2,
  Edit2,
  AlertTriangle,
  Info,
  Building2,
  DollarSign,
} from 'lucide-react';
import type { FuelRecord } from '../types';
import { recalculateFuelSeries, calculateFuelStats } from '../utils/fuelCalculations';
import { formatCurrency, formatDate } from '../utils/formatters';
import { StatCard } from '../components/StatCard';

interface FuelLogPageProps {
  records: FuelRecord[];
  currency: string;
  onAddFuel: () => void;
  onEditFuel: (record: FuelRecord) => void;
  onDeleteFuel: (id: string) => void;
}

export const FuelLogPage: React.FC<FuelLogPageProps> = ({
  records,
  currency,
  onAddFuel,
  onEditFuel,
  onDeleteFuel,
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'charts'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStation, setSelectedStation] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'odometer'>('date');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // Full recalculated series
  const recalculated = recalculateFuelSeries(records);

  // Extract unique fuel stations
  const stations = Array.from(
    new Set(records.map((r) => r.fuelStation).filter((s): s is string => Boolean(s)))
  );

  // Filtered records
  const filtered = recalculated.filter((r) => {
    // Search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchStation = r.fuelStation?.toLowerCase().includes(q);
      const matchNotes = r.notes?.toLowerCase().includes(q);
      const matchOdo = String(r.odometer).includes(q);
      if (!matchStation && !matchNotes && !matchOdo) return false;
    }

    // Station
    if (selectedStation !== 'all' && r.fuelStation !== selectedStation) {
      return false;
    }

    // Date range
    if (startDate && r.date < startDate) return false;
    if (endDate && r.date > endDate + 'T23:59:59') return false;

    return true;
  });

  // Sort
  filtered.sort((a, b) => {
    let comp = 0;
    if (sortBy === 'date') {
      comp = new Date(a.date).getTime() - new Date(b.date).getTime();
    } else {
      comp = a.odometer - b.odometer;
    }
    return sortOrder === 'desc' ? -comp : comp;
  });

  // Calculate summary on filtered slice
  const summary = calculateFuelStats(filtered);

  // Chart data points (chronological)
  const chartPoints = [...filtered]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .filter((r) => r.calculatedEconomyL100km !== null && r.calculatedEconomyL100km !== undefined);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 text-left">
      {/* Header & Main Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] border border-[var(--brand-badge-border)]">
              <Fuel className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-[var(--text-primary)]">Fuel Purchase Log</h1>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Exact full-tank intervals, partial accumulations & fuel consumption
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Switch Table / Charts */}
          <div className="flex items-center p-1 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)]">
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 touch-target transition-all ${
                viewMode === 'table' ? 'bg-[var(--brand-primary)] text-[var(--brand-btn-text)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <TableIcon className="w-4 h-4" />
              <span>Table</span>
            </button>
            <button
              onClick={() => setViewMode('charts')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 touch-target transition-all ${
                viewMode === 'charts' ? 'bg-[var(--brand-primary)] text-[var(--brand-btn-text)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BarChart2 className="w-4 h-4" />
              <span>Charts</span>
            </button>
          </div>

          <button
            onClick={onAddFuel}
            className="btn-brand-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 touch-target shadow-lg shadow-[var(--brand-glow)]"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>+ Add Fill-up</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Average Economy"
          value={summary.averageL100km !== null ? summary.averageL100km : 'N/A'}
          unit={summary.averageL100km !== null ? 'L/100km' : ''}
          subtext={`${summary.validIntervalCount} valid intervals`}
          accentColor="cyan"
          highlight={true}
        />
        <StatCard
          label="Best Economy"
          value={summary.bestL100km !== null ? summary.bestL100km : 'N/A'}
          unit={summary.bestL100km !== null ? 'L/100km' : ''}
          subtext="Lowest consumption"
          accentColor="emerald"
        />
        <StatCard
          label="Worst Economy"
          value={summary.worstL100km !== null ? summary.worstL100km : 'N/A'}
          unit={summary.worstL100km !== null ? 'L/100km' : ''}
          subtext="Highest consumption"
          accentColor="rose"
        />
        <StatCard
          label="Total Fuel"
          value={summary.totalLitres.toLocaleString()}
          unit="L"
          subtext="Volume in selection"
          accentColor="slate"
        />
        <StatCard
          label="Fuel Expenditure"
          value={summary.totalExpenditure.toLocaleString()}
          unit={currency}
          subtext="Total cost paid"
          accentColor="blue"
        />
        <StatCard
          label="Distance Travelled"
          value={summary.totalDistanceTravelled.toLocaleString()}
          unit="km"
          subtext="Span between fill-ups"
          accentColor="slate"
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search station, notes, odometer..."
              className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-amber-500 focus:outline-none"
            />
          </div>

          {/* Station Filter */}
          <div>
            <select
              value={selectedStation}
              onChange={(e) => setSelectedStation(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-amber-500 focus:outline-none"
            >
              <option value="all">All Stations ({stations.length})</option>
              {stations.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-amber-500 focus:outline-none"
              placeholder="From Date"
            />
          </div>

          {/* End Date */}
          <div>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-amber-500 focus:outline-none"
              placeholder="To Date"
            />
          </div>

          {/* Sort Controls */}
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'date' | 'odometer')}
              className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs sm:text-sm touch-target focus:border-amber-500 focus:outline-none"
            >
              <option value="date">Sort by Date</option>
              <option value="odometer">Sort by Odometer</option>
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

      {/* Main Content: Table View */}
      {viewMode === 'table' ? (
        <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden shadow-xl">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-[var(--text-secondary)] space-y-3">
              <Fuel className="w-12 h-12 text-[var(--text-muted)] mx-auto" />
              <div className="text-lg font-bold text-[var(--text-primary)]">No Fuel Records Found</div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                {records.length === 0
                  ? 'Add your first fuel purchase to start computing accurate L/100 km economy.'
                  : 'Try clearing your filters or search term to see records.'}
              </p>
              {records.length === 0 && (
                <button
                  onClick={onAddFuel}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold touch-target"
                >
                  + Add First Fill-up
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[750px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subsurface)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)] font-bold">
                    <th className="py-4 px-4">Date & Time</th>
                    <th className="py-4 px-4">Odometer</th>
                    <th className="py-4 px-4">Litres</th>
                    <th className="py-4 px-4">Total Paid</th>
                    <th className="py-4 px-4">Price / L</th>
                    <th className="py-4 px-4">Fuel Economy</th>
                    <th className="py-4 px-4">Fill Type</th>
                    <th className="py-4 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm font-medium">
                  {filtered.map((record) => (
                    <tr
                      key={record.id}
                      className="hover:bg-[var(--bg-elevated)] transition-colors group"
                    >
                      <td className="py-3.5 px-4 text-[var(--text-primary)]">
                        <div className="font-bold text-[var(--text-primary)]">{formatDate(record.date)}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {record.fuelStation || 'Station Unspecified'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-[var(--text-primary)] text-base">
                          {record.odometer.toLocaleString()}
                        </span>
                        <span className="text-xs text-[var(--text-secondary)] ml-1">km</span>
                        {record.odometerWarning && (
                          <div className="text-[10px] text-rose-500 font-semibold flex items-center gap-1 mt-0.5">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{record.odometerWarning}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-primary)]">
                        {record.litres.toFixed(2)} L
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-amber-500 text-base">
                          {record.totalAmount.toLocaleString()}
                        </span>
                        <span className="text-xs text-[var(--text-secondary)] ml-1">{currency}</span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[var(--text-secondary)] text-xs">
                        {record.pricePerLitre ? `${record.pricePerLitre.toFixed(2)}` : '—'}
                      </td>

                      <td className="py-3.5 px-4">
                        {record.calculatedEconomyL100km !== null && record.calculatedEconomyL100km !== undefined ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--brand-badge-bg)] border border-[var(--brand-badge-border)] text-[var(--brand-primary)] font-mono font-black text-sm">
                            <span>{record.calculatedEconomyL100km}</span>
                            <span className="text-[10px] text-[var(--brand-primary)]/80 font-sans font-bold">L/100km</span>
                          </div>
                        ) : record.intervalStatus === 'first_record' ? (
                          <span className="text-xs text-[var(--text-secondary)] italic">Baseline tank</span>
                        ) : record.intervalStatus === 'partial_accumulating' ? (
                          <span className="text-xs text-sky-500 font-semibold">Accumulating...</span>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">Not available yet</span>
                        )}
                        {record.distanceSinceLastValidFill && (
                          <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                            over {record.distanceSinceLastValidFill} km
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-lg text-xs font-bold uppercase tracking-wider ${
                            record.fillType === 'full'
                              ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30'
                              : 'bg-sky-500/10 text-sky-500 border border-sky-500/30'
                          }`}
                        >
                          {record.fillType}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onEditFuel(record)}
                            className="p-2 text-[var(--text-secondary)] hover:text-[var(--brand-primary)] rounded-lg hover:bg-[var(--bg-subsurface)] touch-target flex items-center justify-center transition-colors"
                            title="Edit Record"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteFuel(record.id)}
                            className="p-2 text-[var(--text-secondary)] hover:text-rose-500 rounded-lg hover:bg-[var(--bg-subsurface)] touch-target flex items-center justify-center transition-colors"
                            title="Delete Record"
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
        /* Charts View */
        <div className="space-y-6">
          {/* Chart 1: Fuel Economy Over Time */}
          <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-[var(--brand-primary)]" /> Fuel Economy Trend (L/100 km)
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">Lower values indicate higher efficiency</p>
              </div>
            </div>

            {chartPoints.length < 2 ? (
              <div className="py-12 text-center text-[var(--text-muted)] text-sm">
                Need at least 2 valid full-tank intervals to plot fuel economy trends.
              </div>
            ) : (
              <div className="space-y-3 pt-2">
                <div className="flex items-end gap-2 h-48 border-b border-l border-[var(--border-subtle)] p-2 overflow-x-auto">
                  {chartPoints.map((pt, idx) => {
                    const val = pt.calculatedEconomyL100km || 0;
                    // Scale 0 to 20 L/100km
                    const heightPercent = Math.min(100, Math.max(10, (val / 16) * 100));
                    return (
                      <div
                        key={pt.id || idx}
                        className="flex-1 min-w-[48px] max-w-[80px] flex flex-col items-center justify-end h-full group"
                      >
                        <span className="text-[11px] font-mono font-bold text-[var(--brand-primary)] opacity-90 group-hover:opacity-100 mb-1">
                          {val}
                        </span>
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className="w-full bg-gradient-to-t from-sky-600 to-[var(--brand-primary)] rounded-t-lg group-hover:brightness-110 transition-all shadow-md shadow-[var(--brand-glow)]"
                        />
                        <span className="text-[10px] text-[var(--text-secondary)] mt-2 truncate w-full text-center">
                          {pt.date.slice(5, 10)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-xs text-[var(--text-secondary)] px-2 font-mono">
                  <span>Earliest: {chartPoints[0].date.slice(0, 10)}</span>
                  <span>Latest: {chartPoints[chartPoints.length - 1].date.slice(0, 10)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Chart 2: Expenditure & Price Trend */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-500" /> Fuel Spend per Fill-up ({currency})
              </h2>
              <div className="space-y-2 pt-2">
                {filtered.slice(0, 6).map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">{formatDate(item.date)}</span>
                    <span className="font-mono font-bold text-emerald-500">
                      {formatCurrency(item.totalAmount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-sky-500" /> Fuel Stations Visited
              </h2>
              <div className="space-y-2 pt-2">
                {stations.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">No fuel stations recorded yet.</p>
                ) : (
                  stations.map((st) => {
                    const count = records.filter((r) => r.fuelStation === st).length;
                    return (
                      <div key={st} className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-primary)]">{st}</span>
                        <span className="px-2 py-0.5 rounded-md bg-[var(--bg-subsurface)] text-sky-500 font-mono font-bold border border-[var(--border-subtle)]">
                          {count} visits
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interval Explanation Card */}
      <div className="p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-start gap-3.5">
        <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed space-y-1">
          <strong className="text-[var(--text-primary)]">How OCTANE calculates L/100 km:</strong>
          <p>
            Distance is measured between consecutive full-tank fill-ups: <code className="text-amber-500 bg-amber-500/10 px-1 py-0.5 rounded font-mono">Current Odometer − Previous Full Tank Odometer</code>. If partial fill-ups happen in between, their litres are automatically accumulated into the ending full tank interval.
          </p>
        </div>
      </div>
    </div>
  );
};
