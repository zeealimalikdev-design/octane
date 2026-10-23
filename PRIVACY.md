# Privacy Policy — OCTANE (Smart Car Wallet)

**Last Updated:** October 2026

## 1. Zero External Data Collection
OCTANE — Smart Car Wallet is designed from the ground up as a **local-only, offline-first application**. 

- **No Remote Servers:** OCTANE does not operate an external application server, cloud database, or analytics backend.
- **No User Accounts:** You do not need an account, username, email address, password, or subscription to use any feature of OCTANE.
- **No Telemetry or Tracking:** OCTANE does not use third-party analytics (such as Google Analytics, Firebase, or telemetry SDKs) or advertising trackers.
- **No Vehicle Network Access:** OCTANE does not connect to your car's OBD-II port, CAN bus, GPS receiver, or vehicle telemetry systems. All odometer readings and costs are entered manually or imported via CSV by the user.

## 2. On-Device Data Storage
All information entered into the application—including vehicle profiles, odometer readings, fuel purchase histories, maintenance notes, service workshop names, and personal expense amounts—is stored directly and exclusively on your device inside the browser's **IndexedDB** database.

This data never leaves your device unless you explicitly initiate a file export (such as exporting a CSV file or downloading a JSON backup).

## 3. Offline Service Worker & Asset Caching
OCTANE employs a Progressive Web App (PWA) Service Worker to cache the application shell, scripts, stylesheets, and local font files (Google Cairo Play) on your device. Once installed, the application requires no internet connection to operate.

## 4. User Control & Data Retention
You maintain complete control over your data:
- **Exporting Data:** You can export your data at any time in standard CSV format or as a versioned JSON backup file via the *Import & Export* section.
- **Deleting Data:** You can delete individual records, edit entries, or perform a complete factory reset via *Settings > Factory Reset & Clear Database*.
- **Browser Clearing:** Clearing your browser cache or site data will remove the IndexedDB database. We encourage users to maintain regular offline JSON backups on a USB flash drive or secondary storage.

## 5. Contact
Because OCTANE is a local-only offline utility that does not communicate with external servers, your data is solely in your possession. For bug reports and open-source contributions, consult the project documentation.
