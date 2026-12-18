import { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS } from './db/db';
import type {
  Vehicle,
  FuelRecord,
  MaintenanceRecord,
  ExpenseRecord,
  ReportingPeriod,
} from './types';
import { Navbar, type NavTab } from './components/Navbar';
import { QuickAddModal } from './components/QuickAddModal';
import { FuelModal } from './components/FuelModal';
import { MaintenanceModal } from './components/MaintenanceModal';
import { ExpenseModal } from './components/ExpenseModal';
import { ConfirmDialog } from './components/ConfirmDialog';

import { DashboardPage } from './pages/DashboardPage';
import { MyCarPage } from './pages/MyCarPage';
import { FuelLogPage } from './pages/FuelLogPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { ExpensesPage } from './pages/ExpensesPage';
import { ReportsPage } from './pages/ReportsPage';
import { ImportExportPage } from './pages/ImportExportPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [period, setPeriod] = useState<ReportingPeriod>('this_month');

  // Modals state
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [fuelModalOpen, setFuelModalOpen] = useState(false);
  const [editingFuel, setEditingFuel] = useState<FuelRecord | null>(null);
  const [maintModalOpen, setMaintModalOpen] = useState<MaintenanceRecord | boolean>(false);
  const [editingMaint, setEditingMaint] = useState<MaintenanceRecord | null>(null);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);

  // Deletion confirm state
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    type: 'fuel' | 'maintenance' | 'expense' | null;
    id: string | null;
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: null,
    id: null,
    title: '',
    message: '',
  });

  // Toast notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Live queries from IndexedDB
  const vehicle = useLiveQuery(() => db.vehicles.toCollection().first()) ?? null;
  const fuelRecords = useLiveQuery(() => db.fuelRecords.toArray()) ?? [];
  const maintenanceRecords = useLiveQuery(() => db.maintenanceRecords.toArray()) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray()) ?? [];
  const settings = useLiveQuery(() => db.settings.get('global_settings')) ?? DEFAULT_SETTINGS;

  // Initialize default period and theme from settings once loaded
  useEffect(() => {
    if (settings?.defaultReportingPeriod) {
      setPeriod(settings.defaultReportingPeriod);
    }
    const t = settings?.theme || 'dark';
    document.documentElement.classList.toggle('dark', t === 'dark');
    document.documentElement.classList.toggle('light', t === 'light');
  }, [settings?.defaultReportingPeriod, settings?.theme]);

  // Handler: Toggle Day / Night Mode
  const handleToggleTheme = async () => {
    const nextTheme: 'dark' | 'light' = (settings.theme || 'dark') === 'dark' ? 'light' : 'dark';
    const updated = {
      ...settings,
      theme: nextTheme,
      updatedAt: new Date().toISOString(),
    };
    await db.settings.put(updated);
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
    document.documentElement.classList.toggle('light', nextTheme === 'light');
    showToast(`Switched to ${nextTheme === 'dark' ? 'Night Mode (Cockpit Stealth Obsidian)' : 'Day Mode (Anti-Glare Frost Platinum)'}`);
  };

  // Handler: Save Vehicle Profile
  const handleSaveVehicle = async (veh: Vehicle) => {
    await db.vehicles.put(veh);
    showToast('Vehicle profile saved successfully.');
  };

  // Handler: Update Odometer Only
  const handleUpdateOdometer = async (newOdo: number) => {
    if (vehicle) {
      await db.vehicles.update(vehicle.id, {
        currentOdometer: newOdo,
        updatedAt: new Date().toISOString(),
      });
      showToast(`Odometer updated to ${newOdo.toLocaleString()} km`);
    } else {
      // Create stub vehicle
      await db.vehicles.put({
        id: 'primary_vehicle',
        make: 'My Vehicle',
        model: 'Car',
        year: new Date().getFullYear(),
        fuelType: 'petrol',
        initialOdometer: 0,
        currentOdometer: newOdo,
        preferredCurrency: settings.currency || 'PKR',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      showToast(`Odometer set to ${newOdo.toLocaleString()} km`);
    }
  };

  // Handler: Save Fuel Record
  const handleSaveFuel = async (record: Partial<FuelRecord>) => {
    const vId = vehicle?.id || 'primary_vehicle';
    const id = record.id || `fuel_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const fullRecord: FuelRecord = {
      ...(record as FuelRecord),
      id,
      vehicleId: vId,
      updatedAt: new Date().toISOString(),
      createdAt: record.createdAt || new Date().toISOString(),
    };

    await db.fuelRecords.put(fullRecord);

    // Sync vehicle odometer if higher
    if (record.odometer && (!vehicle || record.odometer > vehicle.currentOdometer)) {
      await db.syncVehicleOdometer(vId, record.odometer);
    }

    showToast('Fuel purchase logged successfully.');
  };

  // Handler: Save Maintenance Record
  const handleSaveMaintenance = async (record: Partial<MaintenanceRecord>) => {
    const vId = vehicle?.id || 'primary_vehicle';
    const id = record.id || `maint_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const fullRecord: MaintenanceRecord = {
      ...(record as MaintenanceRecord),
      id,
      vehicleId: vId,
      updatedAt: new Date().toISOString(),
      createdAt: record.createdAt || new Date().toISOString(),
    };

    await db.maintenanceRecords.put(fullRecord);

    // Sync vehicle odometer if higher
    if (record.odometer && (!vehicle || record.odometer > vehicle.currentOdometer)) {
      await db.syncVehicleOdometer(vId, record.odometer);
    }

    showToast('Maintenance activity logged successfully.');
  };

  // Handler: Save Expense Record
  const handleSaveExpense = async (record: Partial<ExpenseRecord>) => {
    const vId = vehicle?.id || 'primary_vehicle';
    const id = record.id || `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const fullRecord: ExpenseRecord = {
      ...(record as ExpenseRecord),
      id,
      vehicleId: vId,
      updatedAt: new Date().toISOString(),
      createdAt: record.createdAt || new Date().toISOString(),
    };

    await db.expenses.put(fullRecord);

    if (record.odometer && (!vehicle || record.odometer > vehicle.currentOdometer)) {
      await db.syncVehicleOdometer(vId, record.odometer);
    }

    showToast('Expense recorded successfully.');
  };

  // Handler: Delete Confirmations
  const confirmDeleteFuel = (id: string) => {
    setDeleteConfirm({
      isOpen: true,
      type: 'fuel',
      id,
      title: 'Delete Fuel Record?',
      message: 'This will permanently remove this fuel purchase. Dependent interval fuel economy figures will be recalculated automatically.',
    });
  };

  const confirmDeleteMaintenance = (id: string) => {
    setDeleteConfirm({
      isOpen: true,
      type: 'maintenance',
      id,
      title: 'Delete Maintenance Record?',
      message: 'This service log and its reminders will be deleted from your records.',
    });
  };

  const confirmDeleteExpense = (id: string) => {
    setDeleteConfirm({
      isOpen: true,
      type: 'expense',
      id,
      title: 'Delete Expense?',
      message: 'This standalone expense transaction will be deleted from your ledger.',
    });
  };

  const handleExecuteDelete = async () => {
    if (!deleteConfirm.id || !deleteConfirm.type) return;

    if (deleteConfirm.type === 'fuel') {
      await db.fuelRecords.delete(deleteConfirm.id);
      showToast('Fuel record deleted.');
    } else if (deleteConfirm.type === 'maintenance') {
      await db.maintenanceRecords.delete(deleteConfirm.id);
      showToast('Maintenance record deleted.');
    } else if (deleteConfirm.type === 'expense') {
      await db.expenses.delete(deleteConfirm.id);
      showToast('Expense deleted.');
    }

    setDeleteConfirm({ isOpen: false, type: null, id: null, title: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col selection:bg-amber-500/30 selection:text-amber-500 transition-colors">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickAdd={() => setQuickAddOpen(true)}
        theme={settings.theme || 'dark'}
        onToggleTheme={handleToggleTheme}
        vehicleName={vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : undefined}
        currentOdometer={vehicle?.currentOdometer}
      />

      {/* Toast Alert Banner */}
      {toastMessage && (
        <div className="fixed bottom-6 right-4 z-50 max-w-[calc(100vw-2rem)] px-4 py-3 rounded-2xl btn-brand-primary text-sm shadow-2xl flex items-center gap-2">
          <span className="shrink-0">✓</span>
          <span className="break-words">{toastMessage}</span>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 lg:p-8">
        {activeTab === 'dashboard' && (
          <DashboardPage
            vehicle={vehicle || null}
            fuelRecords={fuelRecords}
            maintenanceRecords={maintenanceRecords}
            expenses={expenses}
            currency={settings.currency || 'PKR'}
            period={period}
            onPeriodChange={setPeriod}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'car' && (
          <MyCarPage
            vehicle={vehicle || null}
            onSaveVehicle={handleSaveVehicle}
            onUpdateOdometerOnly={handleUpdateOdometer}
          />
        )}

        {activeTab === 'fuel' && (
          <FuelLogPage
            records={fuelRecords}
            currency={settings.currency || 'PKR'}
            onAddFuel={() => {
              setEditingFuel(null);
              setFuelModalOpen(true);
            }}
            onEditFuel={(r) => {
              setEditingFuel(r);
              setFuelModalOpen(true);
            }}
            onDeleteFuel={confirmDeleteFuel}
          />
        )}

        {activeTab === 'maintenance' && (
          <MaintenancePage
            records={maintenanceRecords}
            currentOdometer={vehicle?.currentOdometer || 0}
            currency={settings.currency || 'PKR'}
            onAddMaintenance={() => {
              setEditingMaint(null);
              setMaintModalOpen(true);
            }}
            onEditMaintenance={(r) => {
              setEditingMaint(r);
              setMaintModalOpen(true);
            }}
            onDeleteMaintenance={confirmDeleteMaintenance}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesPage
            fuelRecords={fuelRecords}
            maintenanceRecords={maintenanceRecords}
            expenses={expenses}
            currency={settings.currency || 'PKR'}
            onAddExpense={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
            onEditExpense={(e) => {
              setEditingExpense(e);
              setExpenseModalOpen(true);
            }}
            onDeleteExpense={confirmDeleteExpense}
            onEditFuel={(f) => {
              setEditingFuel(f);
              setFuelModalOpen(true);
            }}
            onEditMaintenance={(m) => {
              setEditingMaint(m);
              setMaintModalOpen(true);
            }}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsPage
            fuelRecords={fuelRecords}
            maintenanceRecords={maintenanceRecords}
            expenses={expenses}
            currency={settings.currency || 'PKR'}
            vehicleName={vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : 'Primary Vehicle'}
            currentOdometer={vehicle?.currentOdometer}
          />
        )}

        {activeTab === 'import_export' && (
          <ImportExportPage
            vehicle={vehicle || null}
            fuelRecords={fuelRecords}
            maintenanceRecords={maintenanceRecords}
            expenses={expenses}
            onDataModified={async () => {
              showToast('Data imported and synchronized.');
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            settings={settings}
            onSaveSettings={async (updated) => {
              await db.settings.put(updated);
              showToast('Settings saved.');
            }}
            onResetDatabase={async () => {
              await db.resetAllData();
              showToast('Database reset to factory state.');
            }}
            fuelCount={fuelRecords.length}
            maintenanceCount={maintenanceRecords.length}
            expensesCount={expenses.length}
          />
        )}
      </main>

      {/* Modals */}
      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onSelectType={(type) => {
          if (type === 'fuel') {
            setEditingFuel(null);
            setFuelModalOpen(true);
          } else if (type === 'maintenance') {
            setEditingMaint(null);
            setMaintModalOpen(true);
          } else if (type === 'expense') {
            setEditingExpense(null);
            setExpenseModalOpen(true);
          }
        }}
      />

      <FuelModal
        isOpen={fuelModalOpen}
        onClose={() => {
          setFuelModalOpen(false);
          setEditingFuel(null);
        }}
        onSave={handleSaveFuel}
        initialData={editingFuel}
        defaultFuelType={vehicle?.fuelType || 'petrol'}
        currentOdometer={vehicle?.currentOdometer || 0}
        currency={settings.currency || 'PKR'}
      />

      <MaintenanceModal
        isOpen={Boolean(maintModalOpen)}
        onClose={() => {
          setMaintModalOpen(false);
          setEditingMaint(null);
        }}
        onSave={handleSaveMaintenance}
        initialData={editingMaint}
        currentOdometer={vehicle?.currentOdometer || 0}
        currency={settings.currency || 'PKR'}
        customCategories={settings.customExpenseCategories}
      />

      <ExpenseModal
        isOpen={expenseModalOpen}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
        initialData={editingExpense}
        currentOdometer={vehicle?.currentOdometer || 0}
        currency={settings.currency || 'PKR'}
        customCategories={settings.customExpenseCategories}
      />

      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        title={deleteConfirm.title}
        message={deleteConfirm.message}
        confirmLabel="Delete Record"
        danger={true}
        onConfirm={handleExecuteDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, type: null, id: null, title: '', message: '' })}
      />
    </div>
  );
}

export default App;
