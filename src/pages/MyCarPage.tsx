import React, { useState, useEffect } from 'react';
import {
  Car,
  Camera,
  Save,
  Gauge,
  DollarSign,
  AlertCircle,
  Check,
} from 'lucide-react';
import type { Vehicle, FuelType } from '../types';

interface MyCarPageProps {
  vehicle: Vehicle | null;
  onSaveVehicle: (vehicle: Vehicle) => Promise<void>;
  onUpdateOdometerOnly: (newOdometer: number) => Promise<void>;
}

export const MyCarPage: React.FC<MyCarPageProps> = ({
  vehicle,
  onSaveVehicle,
  onUpdateOdometerOnly,
}) => {
  const [make, setMake] = useState(vehicle?.make || 'Toyota');
  const [model, setModel] = useState(vehicle?.model || 'Corolla');
  const [year, setYear] = useState<string>(vehicle ? String(vehicle.year) : '2022');
  const [variant, setVariant] = useState(vehicle?.variant || '');
  const [registration, setRegistration] = useState(vehicle?.registration || '');
  const [vin, setVin] = useState(vehicle?.vin || '');
  const [fuelType, setFuelType] = useState<FuelType>(vehicle?.fuelType || 'petrol');
  const [engineCapacity, setEngineCapacity] = useState(vehicle?.engineCapacity || '1800');
  const [transmission, setTransmission] = useState(vehicle?.transmission || 'Automatic');
  const [purchaseDate, setPurchaseDate] = useState(vehicle?.purchaseDate || '');
  const [purchasePrice, setPurchasePrice] = useState<string>(
    vehicle?.purchasePrice ? String(vehicle.purchasePrice) : ''
  );
  const [initialOdometer, setInitialOdometer] = useState<string>(
    vehicle ? String(vehicle.initialOdometer) : '0'
  );
  const [currentOdometer, setCurrentOdometer] = useState<string>(
    vehicle ? String(vehicle.currentOdometer) : '45000'
  );
  const [preferredCurrency, setPreferredCurrency] = useState(vehicle?.preferredCurrency || 'PKR');
  const [notes, setNotes] = useState(vehicle?.notes || '');
  const [vehicleImage, setVehicleImage] = useState<string | undefined>(vehicle?.vehicleImage);

  // Quick Odometer update box
  const [quickOdo, setQuickOdo] = useState<string>('');
  const [odoSuccess, setOdoSuccess] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (vehicle) {
      setMake(vehicle.make);
      setModel(vehicle.model);
      setYear(String(vehicle.year));
      setVariant(vehicle.variant || '');
      setRegistration(vehicle.registration || '');
      setVin(vehicle.vin || '');
      setFuelType(vehicle.fuelType);
      setEngineCapacity(vehicle.engineCapacity || '');
      setTransmission(vehicle.transmission || 'Automatic');
      setPurchaseDate(vehicle.purchaseDate || '');
      setPurchasePrice(vehicle.purchasePrice ? String(vehicle.purchasePrice) : '');
      setInitialOdometer(String(vehicle.initialOdometer));
      setCurrentOdometer(String(vehicle.currentOdometer));
      setPreferredCurrency(vehicle.preferredCurrency || 'PKR');
      setNotes(vehicle.notes || '');
      setVehicleImage(vehicle.vehicleImage);
      setQuickOdo(String(vehicle.currentOdometer));
    }
  }, [vehicle]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setVehicleImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveFullProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaveSuccess(false);

    const yearNum = parseInt(year, 10);
    const initOdoNum = parseFloat(initialOdometer);
    const currOdoNum = parseFloat(currentOdometer);
    const priceNum = purchasePrice ? parseFloat(purchasePrice) : undefined;

    if (!make.trim() || !model.trim()) {
      setError('Make and model are required.');
      return;
    }
    if (isNaN(yearNum) || yearNum < 1900 || yearNum > 2100) {
      setError('Please enter a valid model year.');
      return;
    }
    if (isNaN(initOdoNum) || initOdoNum < 0) {
      setError('Initial odometer must be a non-negative number.');
      return;
    }
    if (isNaN(currOdoNum) || currOdoNum < initOdoNum) {
      setError('Current odometer cannot be less than initial odometer.');
      return;
    }

    setIsSaving(true);
    try {
      const updated: Vehicle = {
        id: vehicle?.id || 'primary_vehicle',
        make: make.trim(),
        model: model.trim(),
        year: yearNum,
        variant: variant.trim() || undefined,
        registration: registration.trim() || undefined,
        vin: vin.trim() || undefined,
        fuelType,
        engineCapacity: engineCapacity.trim() || undefined,
        transmission: transmission.trim() || undefined,
        purchaseDate: purchaseDate || undefined,
        purchasePrice: priceNum && !isNaN(priceNum) ? priceNum : undefined,
        initialOdometer: initOdoNum,
        currentOdometer: currOdoNum,
        preferredCurrency: preferredCurrency.trim() || 'PKR',
        notes: notes.trim() || undefined,
        vehicleImage,
        createdAt: vehicle?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await onSaveVehicle(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save vehicle profile';
      setError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickOdometerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(quickOdo);
    if (!isNaN(val) && val >= 0) {
      await onUpdateOdometerOnly(val);
      setCurrentOdometer(String(val));
      setOdoSuccess(true);
      setTimeout(() => setOdoSuccess(false), 2500);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <div>
          <h1 className="text-2xl font-black text-[var(--text-primary)]">My Car — Vehicle Profile</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Configure vehicle specifications, fuel type, and odometer status
          </p>
        </div>

        {/* Quick Odometer Box */}
        <form
          onSubmit={handleQuickOdometerSubmit}
          className="flex items-center gap-2 p-2 rounded-2xl bg-[var(--bg-subsurface)] border border-[var(--brand-badge-border)]"
        >
          <div className="flex items-center gap-2 px-2">
            <Gauge className="w-5 h-5 text-[var(--brand-primary)]" />
            <input
              type="number"
              step="any"
              value={quickOdo}
              onChange={(e) => setQuickOdo(e.target.value)}
              placeholder="Odometer"
              className="w-28 bg-transparent text-[var(--text-primary)] font-mono font-bold text-base focus:outline-none"
            />
            <span className="text-xs text-[var(--text-secondary)] font-semibold">km</span>
          </div>
          <button
            type="submit"
            className="btn-brand-primary px-3.5 py-2 rounded-xl text-xs font-bold touch-target whitespace-nowrap transition-all"
          >
            {odoSuccess ? 'Updated!' : 'Update Odo'}
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-sm flex items-center gap-2">
          <Check className="w-5 h-5 shrink-0" />
          <span>Vehicle profile saved successfully!</span>
        </div>
      )}

      <form onSubmit={handleSaveFullProfile} className="space-y-6">
        {/* Photo & Core Identifiers Card */}
        <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--brand-primary)] flex items-center gap-2">
            <Car className="w-4 h-4" /> Core Information
          </h2>

          <div className="flex flex-col sm:flex-row gap-6 items-start">
            {/* Image Upload Area */}
            <div className="relative group shrink-0">
              {vehicleImage ? (
                <div className="relative w-36 h-36 rounded-2xl overflow-hidden border-2 border-[var(--brand-badge-border)]">
                  <img src={vehicleImage} alt="Vehicle" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setVehicleImage(undefined)}
                    className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-black/80 text-rose-400 hover:text-rose-300 text-xs font-bold"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <label className="w-36 h-36 rounded-2xl bg-[var(--bg-subsurface)] border-2 border-dashed border-[var(--border-subtle)] hover:border-[var(--brand-primary)] flex flex-col items-center justify-center cursor-pointer p-4 text-center group-hover:bg-[var(--bg-elevated)] transition-all">
                  <Camera className="w-8 h-8 text-[var(--text-muted)] group-hover:text-[var(--brand-primary)] mb-2 transition-colors" />
                  <span className="text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                    Add Car Photo
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Make, Model, Year, Trim */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 w-full">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                  Make *
                </label>
                <input
                  type="text"
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  placeholder="e.g. Toyota, Honda, Hyundai"
                  required
                  className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-medium touch-target focus:border-[var(--brand-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                  Model *
                </label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. Corolla, Civic, Tucson"
                  required
                  className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-medium touch-target focus:border-[var(--brand-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                  Model Year *
                </label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder="2022"
                  required
                  className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-lg touch-target focus:border-[var(--brand-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                  Variant / Trim
                </label>
                <input
                  type="text"
                  value={variant}
                  onChange={(e) => setVariant(e.target.value)}
                  placeholder="e.g. Altis Grande 1.8, RS Turbo"
                  className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-[var(--brand-primary)] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Specifications Card */}
        <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-sky-500 flex items-center gap-2">
            <Gauge className="w-4 h-4" /> Drivetrain & Identifiers
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Fuel Type *
              </label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value as FuelType)}
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-sky-500 focus:outline-none"
              >
                <option value="petrol">Petrol / Gasoline</option>
                <option value="diesel">Diesel</option>
                <option value="hybrid">Hybrid (HEV)</option>
                <option value="plug-in hybrid">Plug-in Hybrid (PHEV)</option>
                <option value="electric">Electric (EV)</option>
                <option value="cng">CNG / Gas</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Engine Capacity (cc / Litres)
              </label>
              <input
                type="text"
                value={engineCapacity}
                onChange={(e) => setEngineCapacity(e.target.value)}
                placeholder="e.g. 1800cc, 1.8L"
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Transmission
              </label>
              <select
                value={transmission}
                onChange={(e) => setTransmission(e.target.value)}
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-sky-500 focus:outline-none"
              >
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
                <option value="CVT">CVT</option>
                <option value="Dual-Clutch (DCT/DSG)">Dual-Clutch (DCT/DSG)</option>
                <option value="Direct Drive">Direct Drive (EV)</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Registration / Plate Number
              </label>
              <input
                type="text"
                value={registration}
                onChange={(e) => setRegistration(e.target.value.toUpperCase())}
                placeholder="e.g. ABC-1234, LEB-21-9876"
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono tracking-wider font-bold touch-target focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                VIN / Chassis Number
              </label>
              <input
                type="text"
                value={vin}
                onChange={(e) => setVin(e.target.value.toUpperCase())}
                placeholder="e.g. JT123456789012345"
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-sm touch-target focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Purchase & Odometer Card */}
        <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-2">
            <DollarSign className="w-4 h-4" /> Mileage & Financial Baseline
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Initial Odometer (km) *
              </label>
              <input
                type="number"
                step="any"
                value={initialOdometer}
                onChange={(e) => setInitialOdometer(e.target.value)}
                required
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-lg touch-target focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-[11px] text-[var(--text-secondary)] mt-1 block">When you bought the car</span>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Current Odometer (km) *
              </label>
              <input
                type="number"
                step="any"
                value={currentOdometer}
                onChange={(e) => setCurrentOdometer(e.target.value)}
                required
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--brand-badge-border)] rounded-xl text-[var(--brand-primary)] font-mono text-xl font-bold touch-target focus:border-[var(--brand-primary)] focus:outline-none"
              />
              <span className="text-[11px] text-[var(--text-secondary)] mt-1 block">Live vehicle reading</span>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Preferred Currency *
              </label>
              <input
                type="text"
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value.toUpperCase())}
                placeholder="PKR"
                required
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono font-bold touch-target focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Purchase Date (Optional)
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] touch-target focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
                Purchase Price ({preferredCurrency})
              </label>
              <input
                type="number"
                step="any"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="e.g. 4500000"
                className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] font-mono text-lg touch-target focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--text-secondary)] font-semibold mb-1">
              General Vehicle Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Key codes, insurance policy number, tyre sizes 205/55R16"
              className="w-full px-4 py-3 bg-[var(--bg-subsurface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] text-sm touch-target focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="btn-brand-primary w-full sm:w-auto px-8 py-4 rounded-2xl text-base flex items-center justify-center gap-2.5 touch-target active:scale-95 transition-all"
          >
            <Save className="w-5 h-5 stroke-[2.5]" />
            <span>{isSaving ? 'Saving Profile...' : 'Save Vehicle Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
