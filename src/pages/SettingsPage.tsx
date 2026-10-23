import { useState } from 'react';
import {
  Settings as SettingsIcon,
  DollarSign,
  Bell,
  ShieldCheck,
  Smartphone,
  Save,
  Check,
  Plus,
  Tag,
  Sun,
  Moon,
} from 'lucide-react';
import type { AppSettings, ReportingPeriod } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface SettingsPageProps {
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => Promise<void>;
  onResetDatabase: () => Promise<void>;
  fuelCount: number;
  maintenanceCount: number;
  expensesCount: number;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onSaveSettings,
  onResetDatabase,
  fuelCount,
  maintenanceCount,
  expensesCount,
}) => {
  const [currency, setCurrency] = useState(settings.currency || 'PKR');
  const [theme, setTheme] = useState<'dark' | 'light'>(settings.theme || 'dark');
  const [dateFormat, setDateFormat] = useState(settings.dateFormat || 'YYYY-MM-DD');
  const [defaultPeriod, setDefaultPeriod] = useState<ReportingPeriod>(
    settings.defaultReportingPeriod || 'this_month'
  );
  const [reminderDays, setReminderDays] = useState<string>(
    String(settings.reminderDaysThreshold || 14)
  );
  const [reminderKm, setReminderKm] = useState<string>(
    String(settings.reminderKmThreshold || 500)
  );

  // Custom Categories
  const [customCategories, setCustomCategories] = useState<string[]>(
    settings.customExpenseCategories || []
  );
  const [newCategoryName, setNewCategoryName] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedSuccess(false);

    const daysNum = parseInt(reminderDays, 10) || 14;
    const kmNum = parseInt(reminderKm, 10) || 500;

    const updated: AppSettings = {
      ...settings,
      currency: currency.trim() || 'PKR',
      theme,
      dateFormat,
      defaultReportingPeriod: defaultPeriod,
      reminderDaysThreshold: daysNum,
      reminderKmThreshold: kmNum,
      customExpenseCategories: customCategories,
      updatedAt: new Date().toISOString(),
    };

    await onSaveSettings(updated);
    setIsSaving(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (trimmed && !customCategories.includes(trimmed)) {
      setCustomCategories([...customCategories, trimmed]);
      setNewCategoryName('');
    }
  };

  const handleRemoveCategory = (cat: string) => {
    setCustomCategories(customCategories.filter((c) => c !== cat));
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12 text-left">
      {/* Header */}
      <div className="p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-[var(--brand-badge-bg)] text-[var(--brand-primary)] border border-[var(--brand-badge-border)]">
            <SettingsIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-[var(--text-primary)]">System Settings</h1>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Cockpit theme, units, reminder triggers, categories, local storage and privacy
            </p>
          </div>
        </div>

        {savedSuccess && (
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-500 font-bold text-xs flex items-center gap-1.5 border border-emerald-500/30">
            <Check className="w-4 h-4" />
            <span>Saved!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Core Preferences Card */}
        <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--brand-primary)] flex items-center gap-2">
            <DollarSign className="w-4 h-4" /> Currencies & Regional Units
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Preferred Currency
              </label>
              <input
                type="text"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                placeholder="PKR"
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono font-bold touch-target focus:border-[var(--brand-primary)] focus:outline-none"
              />
              <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                Preserves original transaction values without silent conversion.
              </span>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Distance Unit
              </label>
              <input
                type="text"
                value="Kilometres (km)"
                disabled
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-muted)] font-medium touch-target cursor-not-allowed opacity-80"
              />
              <span className="text-[11px] text-[var(--text-muted)] mt-1 block">Standard metric odometer</span>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Volume Unit
              </label>
              <input
                type="text"
                value="Litres (L)"
                disabled
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-muted)] font-medium touch-target cursor-not-allowed opacity-80"
              />
              <span className="text-[11px] text-[var(--text-muted)] mt-1 block">Standard metric consumption</span>
            </div>
          </div>

          {/* Cockpit Theme / Lighting Mode */}
          <div className="pt-2">
            <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-2">
              Cockpit Lighting Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setTheme('dark');
                  document.documentElement.classList.remove('light');
                  document.documentElement.classList.add('dark');
                }}
                className={`p-4 rounded-2xl border text-left flex items-center gap-3.5 touch-target transition-all ${
                  theme === 'dark'
                    ? 'bg-[var(--brand-badge-bg)] border-[var(--brand-primary)] text-[var(--text-primary)] shadow-md shadow-[var(--brand-glow)]'
                    : 'bg-[var(--bg-subsurface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--brand-badge-border)]'
                }`}
              >
                <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--brand-primary)]">
                  <Moon className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">Night Mode (Cockpit Stealth Obsidian)</div>
                  <div className="text-xs text-[var(--text-secondary)]">Low-glare deep obsidian for night driving</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTheme('light');
                  document.documentElement.classList.remove('dark');
                  document.documentElement.classList.add('light');
                }}
                className={`p-4 rounded-2xl border text-left flex items-center gap-3.5 touch-target transition-all ${
                  theme === 'light'
                    ? 'bg-sky-500/15 border-sky-500 text-[var(--text-primary)] shadow-md'
                    : 'bg-[var(--bg-subsurface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-sky-500/40'
                }`}
              >
                <div className="p-2.5 rounded-xl bg-slate-200 border border-slate-300 text-sky-700">
                  <Sun className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">Day Mode (Anti-Glare Frost Platinum)</div>
                  <div className="text-xs text-[var(--text-secondary)]">High-contrast daytime visibility for car displays</div>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Date Format
              </label>
              <select
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value as any)}
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-[var(--brand-primary)] focus:outline-none"
              >
                <option value="YYYY-MM-DD">YYYY-MM-DD (ISO 8601)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY (UK / Commonwealth)</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Default Dashboard Period
              </label>
              <select
                value={defaultPeriod}
                onChange={(e) => setDefaultPeriod(e.target.value as ReportingPeriod)}
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-[var(--brand-primary)] focus:outline-none"
              >
                <option value="this_month">This Month</option>
                <option value="last_3_months">Last 3 Months</option>
                <option value="last_6_months">Last 6 Months</option>
                <option value="this_year">This Year</option>
                <option value="all_time">All Time</option>
              </select>
            </div>
          </div>
        </div>

        {/* Maintenance Reminder Thresholds */}
        <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-sky-500 flex items-center gap-2">
            <Bell className="w-4 h-4" /> Maintenance Reminder Thresholds
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Alert Days Before Due Date
              </label>
              <input
                type="number"
                value={reminderDays}
                onChange={(e) => setReminderDays(e.target.value)}
                placeholder="14"
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-base touch-target focus:border-sky-500 focus:outline-none"
              />
              <span className="text-[11px] text-[var(--text-muted)] mt-1 block">Default: 14 days in advance</span>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Alert Kilometres Before Due Odometer
              </label>
              <input
                type="number"
                value={reminderKm}
                onChange={(e) => setReminderKm(e.target.value)}
                placeholder="500"
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-base touch-target focus:border-sky-500 focus:outline-none"
              />
              <span className="text-[11px] text-[var(--text-muted)] mt-1 block">Default: 500 km in advance</span>
            </div>
          </div>
        </div>

        {/* Custom Expense Categories */}
        <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-2">
            <Tag className="w-4 h-4" /> Custom Expense Categories
          </h2>

          <div className="flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="e.g. Detailing & Ceramic Coating"
              className="flex-1 px-4 py-2.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-1.5 touch-target"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {customCategories.length === 0 ? (
              <span className="text-xs text-[var(--text-muted)]">No custom categories added yet.</span>
            ) : (
              customCategories.map((c) => (
                <span
                  key={c}
                  className="px-3 py-1.5 rounded-xl bg-[var(--bg-subsurface)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-semibold flex items-center gap-2"
                >
                  <span>{c}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(c)}
                    className="text-[var(--text-secondary)] hover:text-rose-500"
                  >
                    ×
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Save Settings Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="btn-brand-primary px-8 py-3.5 rounded-2xl text-sm flex items-center gap-2 touch-target active:scale-95 transition-all"
          >
            <Save className="w-4 h-4 stroke-[2.5]" />
            <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>

      {/* Storage & Privacy Status Card */}
      <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-500" /> Local Storage & Privacy Architecture
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] text-center font-mono">
          <div>
            <div className="text-xs text-[var(--text-muted)] uppercase">Fuel Records</div>
            <div className="text-xl font-bold text-[var(--brand-primary)] mt-1">{fuelCount}</div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)] uppercase">Maintenance Logs</div>
            <div className="text-xl font-bold text-sky-500 mt-1">{maintenanceCount}</div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)] uppercase">Expenses</div>
            <div className="text-xl font-bold text-emerald-500 mt-1">{expensesCount}</div>
          </div>
        </div>

        <div className="text-xs text-[var(--text-secondary)] space-y-2 leading-relaxed">
          <p>
            <strong className="text-[var(--text-primary)]">Privacy Guarantee:</strong> OCTANE has no external database, user accounts, authentication servers, cloud syncing, or tracking telemetry. 100% of your vehicle records, fuel purchases, and financial totals reside exclusively in your device's private browser IndexedDB storage.
          </p>
          <p>
            <strong className="text-[var(--text-primary)]">Storage Limit Notice:</strong> While IndexedDB supports gigabytes of local storage, clearing browser cache or resetting your Android head unit will erase local data. We strongly recommend using the <em>Export Full Backup</em> feature regularly.
          </p>
        </div>
      </div>

      {/* Android Infotainment & Car Display Installation Guide */}
      <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-[var(--brand-primary)]" /> Android Infotainment PWA Installation
        </h2>

        <div className="text-xs text-[var(--text-primary)] leading-relaxed space-y-2.5">
          <p>
            OCTANE is built as an offline-first Progressive Web App designed specifically for 7-inch to 12-inch car infotainment head units.
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-[var(--text-secondary)]">
            <li>
              <strong className="text-[var(--text-primary)]">Google Chrome / Brave / Kiwi Browser on Android:</strong> Tap the 3-dot browser menu and select <em>"Add to Home screen"</em> or <em>"Install OCTANE"</em>.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">Car Head Unit Custom Browsers:</strong> Some car infotainment units run restricted Android browsers. If the install prompt doesn't appear, open OCTANE inside Chrome, Kiwi, or Samsung Internet, or bookmark the URL.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">Offline Caching:</strong> After the initial page load, all application shell scripts, icons, and Google Cairo Play fonts are cached locally in the Service Worker and remain accessible with no internet connection.
            </li>
          </ul>
        </div>
      </div>

      {/* Danger Zone: Factory Reset */}
      <div className="p-6 rounded-3xl bg-rose-500/5 border border-rose-500/20 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-rose-400">Factory Reset & Clear Database</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Permanently erase all vehicle profiles, fuel logs, maintenance, and expenses from IndexedDB.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold touch-target shadow-lg shadow-rose-900/30 whitespace-nowrap"
          >
            Reset All Data
          </button>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showResetConfirm}
        title="Reset Entire Database?"
        message="This action will permanently delete all vehicle records, fuel purchases, maintenance history, and expenses stored in this browser. This cannot be undone unless you have a JSON backup file."
        confirmLabel="Erase Everything"
        danger={true}
        onConfirm={async () => {
          await onResetDatabase();
          setShowResetConfirm(false);
        }}
        onCancel={() => setShowResetConfirm(false)}
      />
    </div>
  );
};
