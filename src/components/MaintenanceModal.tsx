import React, { useState, useEffect } from 'react';
import { X, Wrench, AlertCircle, Bell } from 'lucide-react';
import type { MaintenanceRecord } from '../types';
import { PREDEFINED_CATEGORIES } from '../db/db';

interface MaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (record: Partial<MaintenanceRecord>) => Promise<void>;
  initialData?: MaintenanceRecord | null;
  currentOdometer?: number;
  currency?: string;
  customCategories?: string[];
}

export const MaintenanceModal: React.FC<MaintenanceModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  currentOdometer = 0,
  currency = 'PKR',
  customCategories = [],
}) => {
  const [date, setDate] = useState('');
  const [odometer, setOdometer] = useState<string>('');
  const [category, setCategory] = useState('Routine service');
  const [description, setDescription] = useState('');
  const [workshop, setWorkshop] = useState('');
  const [labourCost, setLabourCost] = useState<string>('0');
  const [partsCost, setPartsCost] = useState<string>('0');
  const [otherCharges, setOtherCharges] = useState<string>('0');
  const [totalCost, setTotalCost] = useState<string>('0');
  const [nextServiceDate, setNextServiceDate] = useState('');
  const [nextServiceOdometer, setNextServiceOdometer] = useState<string>('');
  const [partsReplaced, setPartsReplaced] = useState('');
  const [warrantyInfo, setWarrantyInfo] = useState('');
  const [invoiceRef, setInvoiceRef] = useState('');
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categories = Array.from(
    new Set([...PREDEFINED_CATEGORIES.maintenance, ...customCategories])
  );

  useEffect(() => {
    if (initialData) {
      setDate(initialData.date);
      setOdometer(String(initialData.odometer));
      setCategory(initialData.category || 'Routine service');
      setDescription(initialData.description || '');
      setWorkshop(initialData.workshop || '');
      setLabourCost(String(initialData.labourCost || 0));
      setPartsCost(String(initialData.partsCost || 0));
      setOtherCharges(String(initialData.otherCharges || 0));
      setTotalCost(String(initialData.totalCost || 0));
      setNextServiceDate(initialData.nextServiceDate || '');
      setNextServiceOdometer(
        initialData.nextServiceOdometer !== undefined ? String(initialData.nextServiceOdometer) : ''
      );
      setPartsReplaced(initialData.partsReplaced || '');
      setWarrantyInfo(initialData.warrantyInfo || '');
      setInvoiceRef(initialData.invoiceRef || '');
      setNotes(initialData.notes || '');
      setReminderEnabled(initialData.reminderEnabled ?? true);
    } else {
      const today = new Date().toISOString().split('T')[0];
      setDate(today);
      setOdometer(currentOdometer ? String(currentOdometer) : '');
      setCategory('Routine service');
      setDescription('');
      setWorkshop('');
      setLabourCost('0');
      setPartsCost('0');
      setOtherCharges('0');
      setTotalCost('0');
      setNextServiceDate('');
      setNextServiceOdometer(currentOdometer ? String(currentOdometer + 5000) : '');
      setPartsReplaced('');
      setWarrantyInfo('');
      setInvoiceRef('');
      setNotes('');
      setReminderEnabled(true);
    }
    setError(null);
  }, [initialData, isOpen, currentOdometer]);

  // Recalculate total cost whenever parts, labour, or other charges change
  const updateTotal = (lab: string, parts: string, other: string) => {
    const l = parseFloat(lab) || 0;
    const p = parseFloat(parts) || 0;
    const o = parseFloat(other) || 0;
    setTotalCost((l + p + o).toFixed(2));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const odomNum = parseFloat(odometer);
    const labNum = parseFloat(labourCost) || 0;
    const partsNum = parseFloat(partsCost) || 0;
    const otherNum = parseFloat(otherCharges) || 0;
    const totNum = parseFloat(totalCost) || (labNum + partsNum + otherNum);
    const nextOdomNum = nextServiceOdometer ? parseFloat(nextServiceOdometer) : undefined;

    if (!date) {
      setError('Service date is required.');
      return;
    }
    if (isNaN(odomNum) || odomNum < 0) {
      setError('Please enter a valid odometer reading in km.');
      return;
    }
    if (!description.trim()) {
      setError('Please enter a description of the work performed.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: initialData?.id,
        date,
        odometer: odomNum,
        category,
        description: description.trim(),
        workshop: workshop.trim() || undefined,
        labourCost: labNum,
        partsCost: partsNum,
        otherCharges: otherNum,
        totalCost: totNum,
        currency,
        nextServiceDate: nextServiceDate || undefined,
        nextServiceOdometer: nextOdomNum,
        partsReplaced: partsReplaced.trim() || undefined,
        warrantyInfo: warrantyInfo.trim() || undefined,
        invoiceRef: invoiceRef.trim() || undefined,
        notes: notes.trim() || undefined,
        reminderEnabled: reminderEnabled && (!!nextServiceDate || nextOdomNum !== undefined),
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save maintenance record';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-xl bg-[var(--bg-surface)] border border-sky-500/30 rounded-3xl p-5 sm:p-7 shadow-2xl my-auto text-left max-h-[92vh] overflow-y-auto transition-colors">
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/20">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                {initialData ? 'Edit Service Record' : 'Add Maintenance / Service'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Authoritative maintenance expenditure & reminders</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--bg-subsurface)] touch-target flex items-center justify-center"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
                Service Date *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-medium touch-target focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
                Odometer (km) *
              </label>
              <input
                type="number"
                step="any"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                placeholder="e.g. 45200"
                required
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-lg touch-target focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
                Service Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-sky-500 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
                Workshop / Mechanic (Optional)
              </label>
              <input
                type="text"
                value={workshop}
                onChange={(e) => setWorkshop(e.target.value)}
                placeholder="e.g. Toyota Dealership, Master Auto"
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
              Description of Work Performed *
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Engine oil 5W-30 synthetic, new oil filter, spark plugs inspected"
              required
              className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-sky-500 focus:outline-none"
            />
          </div>

          {/* Cost breakdown */}
          <div className="p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)]">
            <span className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-3">
              Cost Breakdown ({currency})
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Labour</label>
                <input
                  type="number"
                  step="any"
                  value={labourCost}
                  onChange={(e) => {
                    setLabourCost(e.target.value);
                    updateTotal(e.target.value, partsCost, otherCharges);
                  }}
                  className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-base focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Parts</label>
                <input
                  type="number"
                  step="any"
                  value={partsCost}
                  onChange={(e) => {
                    setPartsCost(e.target.value);
                    updateTotal(labourCost, e.target.value, otherCharges);
                  }}
                  className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-base focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Other Charges</label>
                <input
                  type="number"
                  step="any"
                  value={otherCharges}
                  onChange={(e) => {
                    setOtherCharges(e.target.value);
                    updateTotal(labourCost, partsCost, e.target.value);
                  }}
                  className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-base focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-amber-500 font-bold mb-1">Total Cost</label>
                <input
                  type="number"
                  step="any"
                  value={totalCost}
                  onChange={(e) => setTotalCost(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-amber-500/50 rounded-xl text-amber-500 font-mono text-lg font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Next Service Reminder Config */}
          <div className="p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-sky-500/30">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-sky-500" />
                <span className="text-xs uppercase tracking-wider text-sky-500 font-bold">
                  Next Service Reminder
                </span>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-sky-500 bg-[var(--bg-surface)] border-[var(--border-subtle)] focus:ring-0"
                />
                <span className="text-xs text-[var(--text-secondary)]">Enable Alert</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Due Date</label>
                <input
                  type="date"
                  value={nextServiceDate}
                  onChange={(e) => setNextServiceDate(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Due Odometer (km)</label>
                <input
                  type="number"
                  step="any"
                  value={nextServiceOdometer}
                  onChange={(e) => setNextServiceOdometer(e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full px-3 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-base focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Optional Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Parts Replaced (Optional)
              </label>
              <input
                type="text"
                value={partsReplaced}
                onChange={(e) => setPartsReplaced(e.target.value)}
                placeholder="e.g. Oil filter, Air filter"
                className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Invoice / Receipt Reference
              </label>
              <input
                type="text"
                value={invoiceRef}
                onChange={(e) => setInvoiceRef(e.target.value)}
                placeholder="e.g. INV-2026-089"
                className="w-full px-3 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
              Warranty & Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. 6-month parts warranty from Toyota"
              className="w-full px-3 py-2 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-3 rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subsurface)] font-semibold touch-target transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-7 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-black font-bold touch-target shadow-lg shadow-sky-500/20 transition-all flex items-center gap-2"
            >
              {isSubmitting ? 'Saving...' : initialData ? 'Update Record' : 'Save Service Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
