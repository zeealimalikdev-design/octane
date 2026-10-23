import React from 'react';
import { X, Fuel, Wrench, Receipt } from 'lucide-react';

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectType: (type: 'fuel' | 'maintenance' | 'expense') => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  isOpen,
  onClose,
  onSelectType,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-6 shadow-2xl text-left transition-colors">
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">Add New Record</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">Select transaction type to record</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--bg-subsurface)] touch-target flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 mt-5">
          {/* Fuel Purchase */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectType('fuel');
            }}
            className="group flex items-center gap-4 p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--brand-badge-border)] hover:border-[var(--brand-primary)] hover:bg-[var(--bg-elevated)] transition-all text-left touch-target"
          >
            <div className="p-3.5 rounded-xl bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] border border-[var(--brand-badge-border)] group-hover:scale-105 transition-transform">
              <Fuel className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--brand-primary)] transition-colors">
                Fuel Purchase
              </div>
              <div className="text-xs text-[var(--text-secondary)] truncate">
                Fill-up litres, price, and tank interval calculation
              </div>
            </div>
          </button>

          {/* Maintenance & Repair */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectType('maintenance');
            }}
            className="group flex items-center gap-4 p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-sky-500/20 hover:border-sky-500/60 hover:bg-[var(--bg-elevated)] transition-all text-left touch-target"
          >
            <div className="p-3.5 rounded-xl bg-sky-500/10 text-sky-500 border border-sky-500/30 group-hover:scale-105 transition-transform">
              <Wrench className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-base font-bold text-[var(--text-primary)] group-hover:text-sky-500 transition-colors">
                Maintenance & Repair
              </div>
              <div className="text-xs text-[var(--text-secondary)] truncate">
                Service logs, parts replaced, labour & next service reminders
              </div>
            </div>
          </button>

          {/* General Expense */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectType('expense');
            }}
            className="group flex items-center gap-4 p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-emerald-500/20 hover:border-emerald-500/60 hover:bg-[var(--bg-elevated)] transition-all text-left touch-target"
          >
            <div className="p-3.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 group-hover:scale-105 transition-transform">
              <Receipt className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-base font-bold text-[var(--text-primary)] group-hover:text-emerald-500 transition-colors">
                General Vehicle Expense
              </div>
              <div className="text-xs text-[var(--text-secondary)] truncate">
                Car wash, parking, tolls, insurance, taxes & registration
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
