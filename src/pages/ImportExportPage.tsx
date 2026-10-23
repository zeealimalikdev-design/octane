import { useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Upload,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle,
  Database,
  FileText,
  Fuel,
  Wrench,
  Receipt,
} from 'lucide-react';
import type {
  FuelRecord,
  MaintenanceRecord,
  ExpenseRecord,
  Vehicle,
  FullBackupData,
} from '../types';
import { db } from '../db/db';
import {
  CSV_TEMPLATES,
  CSV_GUIDE_TEXT,
  downloadFile,
  exportFuelToCSV,
  exportMaintenanceToCSV,
  exportExpensesToCSV,
  parseCSVRaw,
  validateFuelImportRows,
  validateMaintenanceImportRows,
  validateExpenseImportRows,
} from '../utils/csv';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface ImportExportPageProps {
  vehicle: Vehicle | null;
  fuelRecords: FuelRecord[];
  maintenanceRecords: MaintenanceRecord[];
  expenses: ExpenseRecord[];
  onDataModified: () => Promise<void>;
}

export const ImportExportPage: React.FC<ImportExportPageProps> = ({
  vehicle,
  fuelRecords,
  maintenanceRecords,
  expenses,
  onDataModified,
}) => {
  const [importType, setImportType] = useState<'fuel' | 'maintenance' | 'expenses'>('fuel');
  const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<Record<string, string>[]>([]);
  const [columnMap, setColumnMap] = useState<Record<string, string>>({});
  const [duplicateAction, setDuplicateAction] = useState<'skip' | 'update' | 'import_new'>('skip');
  const [validationResults, setValidationResults] = useState<any[] | null>(null);
  const [importStep, setImportStep] = useState<'upload' | 'mapping' | 'preview' | 'summary'>('upload');
  const [importSummary, setImportSummary] = useState<{ imported: number; skipped: number; rejected: number } | null>(null);

  // Backup & Restore state
  const [restoreBackupData, setRestoreBackupData] = useState<FullBackupData | null>(null);
  const [restoreMode, setRestoreMode] = useState<'overwrite' | 'merge'>('overwrite');
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [restoreSuccessMsg, setRestoreSuccessMsg] = useState<string | null>(null);
  const [restoreErrorMsg, setRestoreErrorMsg] = useState<string | null>(null);

  // Handle CSV file selection
  const handleCSVFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const parsed = parseCSVRaw(content);
      setParsedHeaders(parsed.headers);
      setParsedRows(parsed.rows);

      // Auto map matching column headers
      const initialMap: Record<string, string> = {};
      const targetFields =
        importType === 'fuel'
          ? ['record_id', 'date', 'odometer_km', 'litres', 'amount', 'fuel_station', 'fill_type', 'notes']
          : importType === 'maintenance'
          ? ['record_id', 'date', 'odometer_km', 'category', 'description', 'workshop', 'labour_cost', 'parts_cost', 'other_cost', 'total_cost', 'next_service_date', 'next_service_odometer_km', 'notes']
          : ['record_id', 'date', 'odometer_km', 'category', 'description', 'amount', 'vendor', 'payment_method', 'receipt_reference', 'notes'];

      targetFields.forEach((field) => {
        const found = parsed.headers.find(
          (h) => h.toLowerCase() === field.toLowerCase() || h.toLowerCase().replace(/_/g, '') === field.toLowerCase().replace(/_/g, '')
        );
        if (found) {
          initialMap[field] = found;
        }
      });
      setColumnMap(initialMap);
      setImportStep('mapping');
    };
    reader.readAsText(file);
  };

  // Run validation on mapped rows
  const handleValidateAndPreview = () => {
    const vId = vehicle?.id || 'primary_vehicle';
    let validated: any[] = [];

    if (importType === 'fuel') {
      validated = validateFuelImportRows(parsedRows, columnMap, fuelRecords, vId);
    } else if (importType === 'maintenance') {
      validated = validateMaintenanceImportRows(parsedRows, columnMap, maintenanceRecords, vId);
    } else {
      validated = validateExpenseImportRows(parsedRows, columnMap, expenses, vId);
    }

    setValidationResults(validated);
    setImportStep('preview');
  };

  // Execute Import
  const handleExecuteImport = async () => {
    if (!validationResults) return;

    let importedCount = 0;
    let skippedCount = 0;
    let rejectedCount = 0;

    await db.transaction('rw', [db.fuelRecords, db.maintenanceRecords, db.expenses, db.vehicles], async () => {
      for (const row of validationResults) {
        if (!row.isValid) {
          rejectedCount++;
          continue;
        }

        if (row.isDuplicate) {
          if (duplicateAction === 'skip') {
            skippedCount++;
            continue;
          } else if (duplicateAction === 'update' && row.existingId) {
            row.data.id = row.existingId;
          } else if (duplicateAction === 'import_new') {
            row.data.id = `${importType}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          }
        }

        if (importType === 'fuel') {
          await db.fuelRecords.put(row.data as FuelRecord);
          importedCount++;
        } else if (importType === 'maintenance') {
          await db.maintenanceRecords.put(row.data as MaintenanceRecord);
          importedCount++;
        } else {
          await db.expenses.put(row.data as ExpenseRecord);
          importedCount++;
        }
      }
    });

    await onDataModified();
    setImportSummary({ imported: importedCount, skipped: skippedCount, rejected: rejectedCount });
    setImportStep('summary');
  };

  // Full Backup Export
  const handleExportFullBackup = async () => {
    const backup = await db.exportFullBackup();
    const jsonStr = JSON.stringify(backup, null, 2);
    const today = new Date().toISOString().split('T')[0];
    downloadFile(jsonStr, `octane_full_backup_${today}.json`, 'application/json;charset=utf-8;');
  };

  // Handle Full Backup File Select
  const handleBackupFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRestoreErrorMsg(null);
    setRestoreSuccessMsg(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (
          !parsed ||
          (!parsed.app?.includes('OCTANE') && !parsed.app?.includes('PAW'))
        ) {
          throw new Error('Not a valid OCTANE or PAW backup file.');
        }
        setRestoreBackupData(parsed);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Invalid JSON file';
        setRestoreErrorMsg(`Backup validation error: ${msg}`);
      }
    };
    reader.readAsText(file);
  };

  // Execute Backup Restore
  const handleExecuteRestore = async () => {
    if (!restoreBackupData) return;
    try {
      const res = await db.restoreFullBackup(restoreBackupData, restoreMode);
      await onDataModified();
      setShowRestoreConfirm(false);
      setRestoreSuccessMsg(
        `Database restored successfully (${res.importedCounts.fuel} fuel, ${res.importedCounts.maintenance} maintenance, ${res.importedCounts.expenses} expenses).`
      );
      setRestoreBackupData(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Restore failed';
      setRestoreErrorMsg(`Restore error: ${msg}`);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 text-left">
      {/* Header */}
      <div className="p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <ArrowUpDown className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-[var(--text-primary)]">Import & Export Center</h1>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              100% local in-browser CSV parsing, column mapping & JSON disaster recovery
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: Full Backup & Restore */}
      <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Database className="w-5 h-5 text-amber-500" /> Complete System Backup & Restore
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Exports entire local database (vehicle, all fuel, services, expenses, and settings) as a single JSON file.
            </p>
          </div>
        </div>

        {restoreSuccessMsg && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-sm flex items-center gap-2">
            <CheckCircle className="w-5 h-5 shrink-0" />
            <span>{restoreSuccessMsg}</span>
          </div>
        )}

        {restoreErrorMsg && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{restoreErrorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Export Full Backup */}
          <div className="p-5 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold text-base">
                <Download className="w-5 h-5 text-amber-500" />
                <span>Export Full JSON Backup</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                Creates a versioned, portable JSON archive of your entire car history. Keep regular backups to protect against browser storage clears.
              </p>
            </div>
            <button
              onClick={handleExportFullBackup}
              className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-sm touch-target shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download Full Backup (.json)</span>
            </button>
          </div>

          {/* Restore Full Backup */}
          <div className="p-5 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold text-base">
                <Upload className="w-5 h-5 text-sky-500" />
                <span>Restore Full JSON Backup</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                Safely restore a previously exported PAW backup with schema validation and conflict prevention.
              </p>
            </div>

            {restoreBackupData ? (
              <div className="space-y-3 p-3.5 rounded-xl bg-[var(--bg-surface)] border border-sky-500/30">
                <div className="text-xs text-[var(--text-primary)] font-bold">
                  Backup verified: {restoreBackupData.vehicle?.model || 'Vehicle'} •{' '}
                  {restoreBackupData.fuelRecords?.length || 0} fuel •{' '}
                  {restoreBackupData.maintenanceRecords?.length || 0} maintenance •{' '}
                  {restoreBackupData.expenses?.length || 0} expenses
                </div>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-[var(--text-primary)] cursor-pointer">
                    <input
                      type="radio"
                      name="restoreMode"
                      value="overwrite"
                      checked={restoreMode === 'overwrite'}
                      onChange={() => setRestoreMode('overwrite')}
                      className="text-amber-500"
                    />
                    <span>Clean Overwrite</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-[var(--text-primary)] cursor-pointer">
                    <input
                      type="radio"
                      name="restoreMode"
                      value="merge"
                      checked={restoreMode === 'merge'}
                      onChange={() => setRestoreMode('merge')}
                      className="text-amber-500"
                    />
                    <span>Merge with existing</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowRestoreConfirm(true)}
                    className="flex-1 py-2 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-black font-bold text-xs touch-target"
                  >
                    Apply Restore
                  </button>
                  <button
                    onClick={() => setRestoreBackupData(null)}
                    className="py-2 px-3 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-bold touch-target hover:bg-[var(--bg-elevated)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <label className="w-full py-3 px-4 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold text-sm touch-target transition-all flex items-center justify-center gap-2 cursor-pointer border border-[var(--border-subtle)]">
                <Upload className="w-4 h-4" />
                <span>Select JSON Backup File</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleBackupFileSelect}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: CSV Templates & User Guide */}
      <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-500" /> Downloadable CSV Sample Templates
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Standardized CSV formats with labeled sample rows (auto-skipped during import)
            </p>
          </div>
          <button
            onClick={() => downloadFile(CSV_GUIDE_TEXT, 'PAW_CSV_Import_Guide.md', 'text/markdown')}
            className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs text-[var(--text-primary)] font-bold flex items-center gap-1.5 touch-target"
          >
            <FileText className="w-4 h-4" />
            <span>Download CSV Guide (.md)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => downloadFile(CSV_TEMPLATES.fuel, 'octane_fuel_template.csv')}
            className="p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] hover:border-amber-500/50 text-left transition-all group touch-target"
          >
            <div className="text-xs uppercase font-bold text-amber-500">Template</div>
            <div className="text-sm font-bold text-[var(--text-primary)] mt-1 group-hover:text-amber-500">
              Fuel Purchase Template
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">octane_fuel_template.csv</div>
          </button>

          <button
            onClick={() => downloadFile(CSV_TEMPLATES.maintenance, 'octane_maintenance_template.csv')}
            className="p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] hover:border-sky-500/50 text-left transition-all group touch-target"
          >
            <div className="text-xs uppercase font-bold text-sky-500">Template</div>
            <div className="text-sm font-bold text-[var(--text-primary)] mt-1 group-hover:text-sky-500">
              Maintenance Template
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">octane_maintenance_template.csv</div>
          </button>

          <button
            onClick={() => downloadFile(CSV_TEMPLATES.expenses, 'octane_expenses_template.csv')}
            className="p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] hover:border-emerald-500/50 text-left transition-all group touch-target"
          >
            <div className="text-xs uppercase font-bold text-emerald-500">Template</div>
            <div className="text-sm font-bold text-[var(--text-primary)] mt-1 group-hover:text-emerald-500">
              Expenses Template
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">octane_expenses_template.csv</div>
          </button>

          <button
            onClick={() => downloadFile(CSV_TEMPLATES.vehicle, 'octane_vehicle_template.csv')}
            className="p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-left transition-all group touch-target"
          >
            <div className="text-xs uppercase font-bold text-[var(--text-secondary)]">Template</div>
            <div className="text-sm font-bold text-[var(--text-primary)] mt-1 group-hover:text-[var(--text-primary)]">
              Vehicle Profile Template
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">octane_vehicle_template.csv</div>
          </button>
        </div>
      </div>

      {/* Section 3: Interactive CSV Import Workflow */}
      <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Upload className="w-5 h-5 text-sky-500" /> Interactive CSV Import Workflow
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Step-by-step import with custom column mapping, row-by-row validation, and duplicate handling
            </p>
          </div>

          {/* Import Category Selector */}
          <div className="flex items-center p-1 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)]">
            {(['fuel', 'maintenance', 'expenses'] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setImportType(t);
                  setImportStep('upload');
                  setValidationResults(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize touch-target transition-all ${
                  importType === t ? 'bg-amber-500 text-black shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Step 1: Upload File */}
        {importStep === 'upload' && (
          <div className="p-8 rounded-2xl bg-[var(--bg-subsurface)] border-2 border-dashed border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-center space-y-4">
            <Upload className="w-10 h-10 text-[var(--text-muted)] mx-auto" />
            <div>
              <div className="text-base font-bold text-[var(--text-primary)]">Select {importType.toUpperCase()} CSV File</div>
              <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-md mx-auto">
                Upload your CSV file. It will be parsed and previewed locally before anything is saved.
              </p>
            </div>
            <label className="inline-block px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs touch-target cursor-pointer shadow-lg shadow-amber-500/20">
              Browse CSV File
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCSVFileSelect}
                className="hidden"
              />
            </label>
          </div>
        )}

        {/* Step 2: Column Mapping */}
        {importStep === 'mapping' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Map CSV Columns</h3>
                <p className="text-xs text-[var(--text-secondary)]">Match your CSV header names to OCTANE fields</p>
              </div>
              <span className="text-xs text-[var(--text-secondary)]">{parsedRows.length} data rows detected</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 p-4 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)]">
              {(importType === 'fuel'
                ? ['date', 'odometer_km', 'litres', 'amount', 'fuel_station', 'fill_type', 'notes']
                : importType === 'maintenance'
                ? ['date', 'odometer_km', 'category', 'description', 'workshop', 'labour_cost', 'parts_cost', 'total_cost', 'notes']
                : ['date', 'odometer_km', 'category', 'description', 'amount', 'vendor', 'notes']
              ).map((field) => (
                <div key={field} className="space-y-1">
                  <label className="block text-[11px] text-[var(--text-secondary)] font-bold uppercase">{field}</label>
                  <select
                    value={columnMap[field] || ''}
                    onChange={(e) => setColumnMap({ ...columnMap, [field]: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs focus:border-amber-500 focus:outline-none"
                  >
                    <option value="">-- Ignore Field --</option>
                    {parsedHeaders.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setImportStep('upload')}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-bold hover:bg-[var(--bg-elevated)]"
              >
                Back
              </button>
              <button
                onClick={handleValidateAndPreview}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs touch-target shadow-lg shadow-amber-500/20"
              >
                Validate & Preview Rows →
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Row Validation & Duplicate Options Preview */}
        {importStep === 'preview' && validationResults && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Review & Confirm Import</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  {validationResults.filter((r) => r.isValid).length} valid rows,{' '}
                  {validationResults.filter((r) => r.isDuplicate).length} duplicates detected
                </p>
              </div>

              {/* Duplicate Handling selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-secondary)]">Duplicates:</span>
                <select
                  value={duplicateAction}
                  onChange={(e) => setDuplicateAction(e.target.value as any)}
                  className="px-3 py-1.5 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-xs font-bold"
                >
                  <option value="skip">Skip Matching</option>
                  <option value="update">Update Matching</option>
                  <option value="import_new">Import as New</option>
                </select>
              </div>
            </div>

            {/* Validation Table */}
            <div className="rounded-2xl border border-[var(--border-subtle)] overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--bg-subsurface)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)] uppercase text-[10px] font-bold">
                    <th className="p-3">Row</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Odometer</th>
                    <th className="p-3">Details</th>
                    <th className="p-3">Notes / Warnings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {validationResults.map((r) => (
                    <tr key={r.rowNumber} className={!r.isValid ? 'bg-rose-500/5' : ''}>
                      <td className="p-3 font-mono text-[var(--text-primary)]">{r.rowNumber}</td>
                      <td className="p-3">
                        {r.isValid ? (
                          r.isDuplicate ? (
                            <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 font-bold">
                              DUPLICATE
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 font-bold">
                              VALID
                            </span>
                          )
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-500 font-bold">
                            REJECTED
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-[var(--text-primary)]">{r.data.date || '—'}</td>
                      <td className="p-3 font-mono text-[var(--text-primary)]">{r.data.odometer ?? '—'}</td>
                      <td className="p-3 text-[var(--text-primary)]">
                        {r.data.litres ? `${r.data.litres}L` : ''}{' '}
                        {r.data.totalAmount ? `${r.data.totalAmount} PKR` : ''}{' '}
                        {r.data.description || ''}
                      </td>
                      <td className="p-3 text-[var(--text-secondary)]">
                        {r.errors.length > 0 && (
                          <span className="text-rose-500 font-semibold">{r.errors.join(', ')}</span>
                        )}
                        {r.warnings.length > 0 && (
                          <span className="text-amber-500">{r.warnings.join(', ')}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setImportStep('mapping')}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-bold hover:bg-[var(--bg-elevated)]"
              >
                Back to Mapping
              </button>
              <button
                onClick={handleExecuteImport}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs touch-target shadow-lg shadow-amber-500/20"
              >
                Confirm & Import Records
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Summary */}
        {importStep === 'summary' && importSummary && (
          <div className="p-8 rounded-2xl bg-[var(--bg-subsurface)] border border-emerald-500/30 text-center space-y-4">
            <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
            <div className="text-xl font-bold text-[var(--text-primary)]">Import Complete!</div>
            <div className="flex items-center justify-center gap-6 text-sm font-mono">
              <span className="text-emerald-500 font-bold">{importSummary.imported} Imported</span>
              <span className="text-amber-500 font-bold">{importSummary.skipped} Skipped</span>
              <span className="text-rose-500 font-bold">{importSummary.rejected} Rejected</span>
            </div>
            <button
              onClick={() => {
                setImportStep('upload');
                setValidationResults(null);
              }}
              className="px-6 py-2.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold text-xs border border-[var(--border-subtle)]"
            >
              Done / Import Another File
            </button>
          </div>
        )}
      </div>

      {/* Section 4: CSV Exports */}
      <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-5">
        <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <Download className="w-5 h-5 text-[var(--brand-primary)]" /> Export CSV Datasets
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Clean UTF-8 CSV exports suitable for Microsoft Excel, Google Sheets, or local archiving
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => exportFuelToCSV(fuelRecords)}
            className="p-5 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] hover:border-[var(--brand-primary)]/50 text-left transition-all group touch-target flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold text-sm group-hover:text-[var(--brand-primary)]">
                <Fuel className="w-4 h-4 text-[var(--brand-primary)]" /> Export Fuel Purchases
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-2">{fuelRecords.length} records in database</p>
            </div>
            <div className="mt-4 text-xs font-bold text-[var(--brand-primary)]">Download CSV →</div>
          </button>

          <button
            onClick={() => exportMaintenanceToCSV(maintenanceRecords)}
            className="p-5 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] hover:border-sky-500/50 text-left transition-all group touch-target flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold text-sm group-hover:text-sky-500">
                <Wrench className="w-4 h-4 text-sky-500" /> Export Maintenance
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-2">{maintenanceRecords.length} records in database</p>
            </div>
            <div className="mt-4 text-xs font-bold text-sky-500">Download CSV →</div>
          </button>

          <button
            onClick={() => exportExpensesToCSV(expenses)}
            className="p-5 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] hover:border-emerald-500/50 text-left transition-all group touch-target flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold text-sm group-hover:text-emerald-500">
                <Receipt className="w-4 h-4 text-emerald-500" /> Export General Expenses
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-2">{expenses.length} records in database</p>
            </div>
            <div className="mt-4 text-xs font-bold text-emerald-500">Download CSV →</div>
          </button>
        </div>
      </div>

      {/* Confirmation Dialog for Full Restore */}
      <ConfirmDialog
        isOpen={showRestoreConfirm}
        title="Restore Full Database?"
        message={`Are you sure you want to ${
          restoreMode === 'overwrite'
            ? 'OVERWRITE your existing records with this backup? Existing records will be replaced.'
            : 'MERGE this backup into your current database?'
        }`}
        confirmLabel="Confirm & Restore"
        danger={restoreMode === 'overwrite'}
        onConfirm={handleExecuteRestore}
        onCancel={() => setShowRestoreConfirm(false)}
      />
    </div>
  );
};
