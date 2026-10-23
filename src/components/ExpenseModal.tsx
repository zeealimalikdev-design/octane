import React, { useState, useEffect } from 'react';
import { X, Receipt, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import type { ExpenseRecord } from '../types';
import { PREDEFINED_CATEGORIES } from '../db/db';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (record: Partial<ExpenseRecord>) => Promise<void>;
  initialData?: ExpenseRecord | null;
  currentOdometer?: number;
  currency?: string;
  customCategories?: string[];
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  currentOdometer = 0,
  currency = 'PKR',
  customCategories = [],
}) => {
  const [date, setDate] = useState('');
  const [category, setCategory] = useState('Car wash');
  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [vendor, setVendor] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [odometer, setOdometer] = useState<string>('');
  const [receiptRef, setReceiptRef] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter out fuel and maintenance categories to avoid confusing the user
  const standaloneCategories = Array.from(
    new Set([
      'Car wash',
      'Parking',
      'Tolls',
      'Engine oil and fluids',
      'Other running costs',
      ...PREDEFINED_CATEGORIES.ownership,
      ...customCategories,
    ])
  );

  useEffect(() => {
    if (initialData) {
      setDate(initialData.date);
      setCategory(initialData.category || 'Car wash');
      setAmount(String(initialData.amount || ''));
      setDescription(initialData.description || '');
      setVendor(initialData.vendor || '');
      setPaymentMethod(initialData.paymentMethod || 'Cash');
      setOdometer(initialData.odometer ? String(initialData.odometer) : '');
      setReceiptRef(initialData.receiptRef || '');
      setNotes(initialData.notes || '');
      setShowAdvanced(Boolean(initialData.vendor || initialData.odometer || initialData.receiptRef || initialData.notes));
    } else {
      const today = new Date().toISOString().split('T')[0];
      setDate(today);
      setCategory('Car wash');
      setAmount('');
      setDescription('');
      setVendor('');
      setPaymentMethod('Cash');
      setOdometer(currentOdometer ? String(currentOdometer) : '');
      setReceiptRef('');
      setNotes('');
      setShowAdvanced(false);
    }
    setError(null);
  }, [initialData, isOpen, currentOdometer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const amountNum = parseFloat(amount);
    const odomNum = odometer ? parseFloat(odometer) : undefined;

    if (!date) {
      setError('Date is required.');
      return;
    }
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Please enter a positive expense amount.');
      return;
    }
    if (!description.trim()) {
      setError('Please provide a description.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: initialData?.id,
        date,
        category,
        amount: amountNum,
        description: description.trim(),
        currency,
        vendor: vendor.trim() || undefined,
        paymentMethod,
        odometer: odomNum && !isNaN(odomNum) ? odomNum : undefined,
        receiptRef: receiptRef.trim() || undefined,
        notes: notes.trim() || undefined,
        recordType: 'standalone',
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save expense';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-lg bg-[var(--bg-surface)] border border-emerald-500/30 rounded-3xl p-5 sm:p-7 shadow-2xl my-auto text-left max-h-[92vh] overflow-y-auto transition-colors">
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                {initialData ? 'Edit Expense' : 'Add Vehicle Expense'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Standalone running & ownership costs</p>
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
                Date *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-medium touch-target focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
                Amount ({currency}) *
              </label>
              <input
                type="number"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 1500"
                required
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-xl font-bold touch-target focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-emerald-500 focus:outline-none"
            >
              {standaloneCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
              Description *
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Full car wash & interior vacuum, Motorway toll tax"
              required
              className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Collapsible Optional Section */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] py-2"
            >
              <span>Additional Details (Vendor, Odometer, Receipt)</span>
              {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-3 p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Vendor / Provider</label>
                    <input
                      type="text"
                      value={vendor}
                      onChange={(e) => setVendor(e.target.value)}
                      placeholder="e.g. Speed Wash, One Network"
                      className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Card (Debit/Credit)">Card (Debit/Credit)</option>
                      <option value="M-Tag / Toll Tag">M-Tag / Toll Tag</option>
                      <option value="Digital Wallet">Digital Wallet</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Odometer (km)</label>
                    <input
                      type="number"
                      step="any"
                      value={odometer}
                      onChange={(e) => setOdometer(e.target.value)}
                      placeholder="e.g. 45300"
                      className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-base focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Receipt / Invoice Ref</label>
                    <input
                      type="text"
                      value={receiptRef}
                      onChange={(e) => setReceiptRef(e.target.value)}
                      placeholder="e.g. REC-5849"
                      className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Notes</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Quarterly wash subscription"
                    className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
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
              className="px-7 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold touch-target shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
            >
              {isSubmitting ? 'Saving...' : initialData ? 'Update Expense' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
