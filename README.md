# OCTANE — Smart Car Wallet ⚡🚗

> **Professional, Offline-First Progressive Web App for Car Infotainment & Personal Vehicle Management**

---

## 1. Overview

**OCTANE (Smart Car Wallet)** is an offline-first Progressive Web App designed specifically for **Android-based car infotainment systems** (7-inch, 9-inch, 10-inch, 12-inch head units), Android tablets, smartphones, and desktop browsers.

OCTANE serves as a personal vehicle management ledger, fuel economy calculator, maintenance tracker, and expense monitor.

### Key Highlights
- **100% Offline & Private:** No accounts, no subscriptions, no cloud databases, no external API calls, and zero tracking analytics. All records reside exclusively in your device's browser **IndexedDB** database.
- **Automotive Ergonomics:** High-contrast cockpit aesthetic, min 48px touch targets, minimal typing while parked, and responsive landscape & portrait layouts.
- **Day & Night Cockpit Themes:** Instant one-touch toggle between high-contrast Day Mode (frost platinum surfaces with sunlight glare resistance) and Night Mode (deep carbon obsidian with electric cyan accents).
- **Accurate L/100 km Fuel Economy:** Rigorous tank-interval calculation engine with automatic accumulation of partial fill-ups between full tanks.
- **Auto Litres Calculation:** Real-time bi-directional computation of purchased volume from price per litre and total amount paid.
- **Unified Ledger without Double Counting:** Authoritative fuel fill-ups and maintenance logs are automatically synchronized with general running and ownership expenses into a single ledger without duplicated charges.
- **Strict Google Cairo Play Typography:** Custom bundled and cached offline font throughout the UI with zero layout shift.
- **Complete Import & Disaster Recovery:** CSV import with custom column mapping, validation, duplicate prevention, downloadable CSV sample templates with guides, and one-click JSON full backup & restore (compatible with both OCTANE and legacy PAW backups).

---

## 2. Main Navigation & Feature Sections

1. **Dashboard:** Live vehicle HUD summary (make, model, year, registration, current odometer, latest fuel purchase & maintenance dates), period statistics for fuel and expenses, active maintenance reminder alerts, and quick actions.
2. **My Car:** Complete vehicle profile management (make, model, year, variant, fuel type, transmission, engine capacity, VIN, registration, purchase date/price, initial and current odometer, currency, vehicle photo storage in IndexedDB).
3. **Fuel Log:** Complete fuel purchase history with automatic litre and price-per-litre calculation, full/partial tank tracking, table view, SVG trend charts, period aggregations, and station filters.
4. **Maintenance:** Service and repair management with list view and chronological timeline view, parts replaced, labour vs parts breakdown, invoice references, and service reminders by date & odometer.
5. **Expenses:** Consolidated vehicle expense ledger combining fuel, maintenance, and standalone costs (wash, parking, tolls, taxes, insurance, loan charges) with cost-per-kilometre analysis.
6. **Reports:** Analytical charts, monthly expenditure trends, fuel economy over time, category breakdowns, highest-cost transactions, and downloadable CSV summary reports.
7. **Import & Export:** 100% client-side CSV import with auto column mapping, row validation, duplicate handling (`skip`, `update`, `import_new`), downloadable templates, CSV exports, and full JSON backup/restore.
8. **Settings:** Lighting theme (Day / Night / Auto), currency configuration (defaulting to PKR, extensible), distance and volume units, date formatting, custom expense categories manager, storage statistics, and factory reset option.

---

## 3. Fuel Economy Calculation Formula (L/100 km)

Fuel economy calculations adhere strictly to the tank-to-tank interval standard:

$$\text{Distance Travelled} = \text{Current Odometer} - \text{Previous Valid Full-Tank Odometer}$$

$$\text{Fuel Consumption (L/100 km)} = \frac{\text{Litres Attributed to Interval}}{\text{Distance Travelled}} \times 100$$

### Partial Fill-Up Accumulation Example
1. **Initial Full Fill:** Odometer 50,000 km (Baseline).
2. **Partial Fill:** 10 litres purchased at 50,300 km (Volume accumulates; status = `partial_accumulating`).
3. **Ending Full Fill:** 30 litres purchased at 50,600 km (Interval ends).
   - Interval Litres = $10 + 30 = 40\text{ litres}$
   - Interval Distance = $50,600 - 50,000 = 600\text{ km}$
   - Fuel Economy = $\frac{40}{600} \times 100 = \mathbf{6.67\text{ L/100 km}}$

### Aggregate Period Economy
When calculating period averages, OCTANE uses the weighted aggregate formula rather than naive arithmetic averaging:
$$\text{Average L/100 km} = \frac{\sum \text{Litres in Valid Intervals}}{\sum \text{Distance in Valid Intervals}} \times 100$$

---

## 4. Technology Stack

- **Framework:** React 19 with TypeScript
- **Bundler:** Vite 8
- **Styling:** Tailwind CSS 4 (Electric Cyan & Carbon Obsidian / Frost Platinum themes)
- **Database:** IndexedDB managed via Dexie.js (`dexie`, `dexie-react-hooks`)
- **PWA & Offline Service Worker:** `vite-plugin-pwa` with Workbox offline precaching
- **CSV Parser & Generator:** PapaParse
- **Icons:** Lucide React
- **Typography:** Google Cairo Play (bundled locally in `/public/fonts/` for offline usage)
- **Testing:** Vitest with jsdom and `fake-indexeddb`

---

## 5. Getting Started & Setup

### Prerequisites
- Node.js (v18 or higher; v24 recommended)
- npm (v9 or higher)

### Installation
```bash
# Clone or navigate to the project directory
git clone https://github.com/zeealimalikdev-design/octane.git
cd octane

# Install dependencies
npm install

# Run development server
npm run dev
```

### Running Automated Tests
```bash
npm test
```
All unit and integration tests (fuel calculations, partial fill accumulations, ledger deduplication, CSV parsing, backup/restore, reminders) execute in ~2 seconds.

### Building for Production
```bash
npm run build
```
Generates production assets, Service Worker, and PWA Web App Manifest in `dist/`.

### Previewing Production Build
```bash
npm run preview
```

---

## 6. Android Infotainment & Car Display Installation

### Compatibility Note
Car head units run various versions of Android (Android 9, 10, 11, 12, 13, and Android Automotive OS). Most infotainment units allow installing PWAs directly through a supported browser.

### Recommended Browsers for Car Screens
1. **Google Chrome** (Recommended)
2. **Kiwi Browser** (Excellent touch & extension support for car displays)
3. **Samsung Internet**
4. **Brave Browser**

### Installation Steps on Car Head Units
1. Deploy or host the production build over **HTTPS** (or run locally on `localhost`).
2. Open the URL in your car's Android browser.
3. Tap the browser menu (three dots `⋮`) in the top right.
4. Select **"Add to Home Screen"** or **"Install OCTANE"**.
5. Confirm the prompt. The OCTANE icon will now appear in your vehicle's app drawer or home launcher as an independent fullscreen automotive app.
6. **Offline Use:** Disconnect your hotspot or vehicle data. Reopen OCTANE from your launcher; all features, databases, and Cairo Play fonts will function seamlessly.

---

## 7. Backup & Data Safety

- Your data is stored locally in the browser's IndexedDB.
- **To prevent accidental data loss:** Periodically navigate to **Import & Export** and tap **"Download Full Backup (.json)"**.
- If you switch devices or reset your car head unit, simply tap **"Select JSON Backup File"** and choose **"Clean Overwrite"** or **"Merge with existing"** to restore your data.

---

## 8. License

OCTANE (Smart Car Wallet) is released under the **MIT License**.
