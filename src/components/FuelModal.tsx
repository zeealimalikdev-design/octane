import React, { useState, useEffect } from 'react';
import { X, Fuel, AlertCircle } from 'lucide-react';
import type { FuelRecord, FillType } from '../types';

interface FuelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (record: Partial<FuelRecord>) => Promise<void>;
  initialData?: FuelRecord | null;
  defaultFuelType?: string;
  currentOdometer?: number;
  currency?: string;
}

export const FuelModal: React.FC<FuelModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  defaultFuelType = 'petrol',
  currentOdometer = 0,
  currency = 'PKR',
}) => {
  const [date, setDate] = useState('');
  const [odometer, setOdometer] = useState<string>('');
  const [litres, setLitres] = useState<string>('');
  const [totalAmount, setTotalAmount] = useState<string>('');
  const [pricePerLitre, setPricePerLitre] = useState<string>('');
  const [fuelStation, setFuelStation] = useState('');
  const [fuelType, setFuelType] = useState(defaultFuelType);
  const [fillType, setFillType] = useState<FillType>('full');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setDate(initialData.date.slice(0, 16));
      setOdometer(String(initialData.odometer));
      setLitres(String(initialData.litres));
      setTotalAmount(String(initialData.totalAmount));
      setPricePerLitre(initialData.pricePerLitre ? String(initialData.pricePerLitre) : '');
      setFuelStation(initialData.fuelStation || '');
      setFuelType(initialData.fuelType || defaultFuelType);
      setFillType(initialData.fillType || 'full');
      setPaymentMethod(initialData.paymentMethod || 'Cash');
      setNotes(initialData.notes || '');
    } else {
      // Default to current date/time
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const localIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
      setDate(localIso);
      setOdometer(currentOdometer ? String(currentOdometer) : '');
      setLitres('');
      setTotalAmount('');
      setPricePerLitre('');
      setFuelStation('');
      setFuelType(defaultFuelType);
      setFillType('full');
      setPaymentMethod('Cash');
      setNotes('');
    }
    setError(null);
  }, [initialData, isOpen, defaultFuelType, currentOdometer]);

  // 3-way auto-calculation between Litres, Total Paid, and Price per Litre
  const handleAmountChange = (val: string) => {
    setTotalAmount(val);
    const amt = parseFloat(val);
    const ppl = parseFloat(pricePerLitre);
    const ltr = parseFloat(litres);

    if (!isNaN(amt) && amt > 0) {
      if (!isNaN(ppl) && ppl > 0) {
        // Amount and Price per Litre known -> calculate Litres
        setLitres(Number((amt / ppl).toFixed(2)).toString());
      } else if (!isNaN(ltr) && ltr > 0) {
        // Amount and Litres known -> calculate Price per Litre
        setPricePerLitre((amt / ltr).toFixed(2));
      }
    }
  };

  const handlePricePerLitreChange = (val: string) => {
    setPricePerLitre(val);
    const ppl = parseFloat(val);
    const amt = parseFloat(totalAmount);
    const ltr = parseFloat(litres);

    if (!isNaN(ppl) && ppl > 0) {
      if (!isNaN(amt) && amt > 0) {
        // Price per Litre and Amount known -> calculate Litres automatically!
        setLitres(Number((amt / ppl).toFixed(2)).toString());
      } else if (!isNaN(ltr) && ltr > 0) {
        // Price per Litre and Litres known -> calculate Total Amount
        setTotalAmount((ppl * ltr).toFixed(2));
      }
    }
  };

  const handleLitresChange = (val: string) => {
    setLitres(val);
    const ltr = parseFloat(val);
    const ppl = parseFloat(pricePerLitre);
    const amt = parseFloat(totalAmount);

    if (!isNaN(ltr) && ltr > 0) {
      if (!isNaN(ppl) && ppl > 0) {
        // Litres and Price per Litre known -> calculate Total Amount
        setTotalAmount((ltr * ppl).toFixed(2));
      } else if (!isNaN(amt) && amt > 0) {
        // Litres and Total Amount known -> calculate Price per Litre
        setPricePerLitre((amt / ltr).toFixed(2));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const odomNum = parseFloat(odometer);
    const litresNum = parseFloat(litres);
    const amountNum = parseFloat(totalAmount);
    const pplNum = parseFloat(pricePerLitre);

    if (!date) {
      setError('Please select a valid date and time.');
      return;
    }
    if (isNaN(odomNum) || odomNum < 0) {
      setError('Please enter a valid odometer reading in km.');
      return;
    }
    if (isNaN(litresNum) || litresNum <= 0) {
      setError('Please enter litres purchased (greater than 0).');
      return;
    }
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Please enter the total amount paid.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: initialData?.id,
        date,
        odometer: odomNum,
        litres: litresNum,
        totalAmount: amountNum,
        pricePerLitre: !isNaN(pplNum) && pplNum > 0 ? pplNum : Number((amountNum / litresNum).toFixed(2)),
        fuelStation: fuelStation.trim() || undefined,
        fuelType,
        fillType,
        paymentMethod,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save record';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--brand-badge-border)] rounded-3xl p-5 sm:p-7 shadow-2xl my-auto text-left transition-colors">
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] border border-[var(--brand-badge-border)]">
              <Fuel className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                {initialData ? 'Edit Fuel Purchase' : 'Add Fuel Purchase'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Authoritative fuel expenditure record</p>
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
                Date & Time *
              </label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-medium touch-target focus:border-[var(--brand-primary)] focus:outline-none"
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
                placeholder="e.g. 45000"
                required
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-lg touch-target focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>
          </div>

          {/* Fill Type Selector */}
          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
              Fill-up Type (For L/100 km Economy) *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFillType('full')}
                className={`py-3 px-4 rounded-xl border text-sm font-bold flex flex-col items-center justify-center gap-1 touch-target transition-all ${
                  fillType === 'full'
                    ? 'bg-[var(--brand-badge-bg)] border-[var(--brand-primary)] text-[var(--brand-primary)] shadow-md'
                    : 'bg-[var(--bg-subsurface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--brand-primary)]/50'
                }`}
              >
                <span>Full Tank (Complete)</span>
                <span className="text-[10px] text-[var(--text-muted)] font-normal">Calculates consumption interval</span>
              </button>
              <button
                type="button"
                onClick={() => setFillType('partial')}
                className={`py-3 px-4 rounded-xl border text-sm font-bold flex flex-col items-center justify-center gap-1 touch-target transition-all ${
                  fillType === 'partial'
                    ? 'bg-sky-500/20 border-sky-500 text-sky-500 shadow-md'
                    : 'bg-[var(--bg-subsurface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-sky-500/50'
                }`}
              >
                <span>Partial Fill</span>
                <span className="text-[10px] text-[var(--text-muted)] font-normal">Accumulates until next full tank</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
                Litres *
              </label>
              <input
                type="number"
                step="0.01"
                value={litres}
                onChange={(e) => handleLitresChange(e.target.value)}
                placeholder="45.0"
                required
                className="w-full px-3 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-lg touch-target focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
                Total Paid ({currency}) *
              </label>
              <input
                type="number"
                step="0.01"
                value={totalAmount}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="12000"
                required
                className="w-full px-3 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-lg touch-target focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
                Per Litre ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                value={pricePerLitre}
                onChange={(e) => handlePricePerLitreChange(e.target.value)}
                placeholder="266.6"
                className="w-full px-3 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-lg touch-target focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
                Fuel Station (Optional)
              </label>
              <input
                type="text"
                value={fuelStation}
                onChange={(e) => setFuelStation(e.target.value)}
                placeholder="e.g. Shell, Total Parco"
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-[var(--brand-primary)] focus:outline-none"
              >
                <option value="Cash">Cash</option>
                <option value="Card (Debit/Credit)">Card (Debit/Credit)</option>
                <option value="Digital Wallet">Digital Wallet / EasyPaisa / JazzCash</option>
                <option value="Fuel Card">Fuel Card / Fleet Card</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Full highway tank, AC on entire drive"
              className="w-full px-4 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm touch-target focus:border-[var(--brand-primary)] focus:outline-none"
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
              className="btn-brand-primary px-7 py-3 rounded-xl font-bold touch-target transition-all flex items-center gap-2"
            >
              {isSubmitting ? 'Saving...' : initialData ? 'Update Record' : 'Save Fuel Purchase'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
