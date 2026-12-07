# Bakasyunan Resort Management System

A resort operations app for reservations, front desk, dining, billing, housekeeping and reports. The interface is built with HTML, CSS and vanilla JavaScript, and it ships with a small Node.js server that saves the whole dataset to a local JSON file (default, no dependencies) or to MySQL.

The app still works without the server: data falls back to `localStorage`, so it can be opened with any static file server.

## Quick start

### Recommended: built-in Node server

Requires Node.js 18 or newer. There are no npm dependencies to install.

```bash
node server.js
# or
npm start
```

Open **http://127.0.0.1:8000**. The server:

- serves only the app and its assets (`index.html`, `css/`, `js/`, `assets/`); `.env`, `data/`, `db/` and the server code are never served,
- stores data in `data/db.json`,
- creates `data/db.json` from `data/seed.json` on first run (default rooms, menus, inventory and settings, no guests or accounts),
- keeps a backup at `data/db.backup.json`,
- exposes a small JSON API (see below).

To use another port:

```bash
# Windows PowerShell
$env:PORT=8080; node server.js

# macOS / Linux
PORT=8080 node server.js
```

### Static hosting (no backend)

Any static server works and the app will use `localStorage` only:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

VS Code Live Server works too.

If a backend is available, the browser hydrates from it and sends changes back automatically. If it is not, the sync badge in the top bar reads **Offline · saved on this device** and nothing is lost.

### Using MySQL / MariaDB (optional)

The server can store everything in MySQL instead of `data/db.json`. The front-end does not change.

1. Install MySQL 8+ or MariaDB 10.5+ (XAMPP / Laragon / MySQL Installer all work) and start it.
2. Install the one dependency:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and set your MySQL user and password:
   ```
   DB_DRIVER=mysql
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=your-password
   MYSQL_DATABASE=resort_db
   ```
4. Start the app. On first run it creates the database and tables from `db/schema.sql` and loads `data/seed.json`:
   ```bash
   npm start
   ```
   `GET /api/health` now reports `"storage": "mysql"`.

**Keep your existing data:** run `npm run db:migrate` once to copy `data/db.json` (or any backup JSON: `node scripts/migrate-json-to-mysql.js path/to/file.json`) into MySQL.

**Manual setup (phpMyAdmin / mysql CLI):** import `db/schema.sql` yourself (`mysql -u root -p < db/schema.sql`).

**Test it:** `MYSQL_DATABASE=resort_test npm run db:test` saves the seed data to MySQL, reads it back and checks it is identical (this replaces the data in that database, so use a test one).

Tables: `settings`, `payment_methods`, `users`, `rooms`, `guests`, `reservations`, `checkins`, `room_accounts`, `room_charges`, `room_payments`, `payments`, `food_items`, `beverages`, `souvenirs`, `orders`, `order_items`, `inventory`, `housekeeping`, `notifications`, `activity_logs`, `app_meta`.
Fields the UI adds later are kept in each table's `extra` JSON column, so nothing is lost.
Staff passwords are stored as scrypt hashes (`users.password_hash` in MySQL, `passwordHash` in `data/db.json`) and are never sent to the browser.

## First sign-in and roles

There are no built-in accounts. On a fresh install the sign-in screen shows a notice with a link to **Create the administrator account**; the **first** account you register is the administrator.

**Registration has no role field.** After the first account, everyone who registers from the **Register** link becomes a normal **User**. Only an administrator can give someone another role: open **Users** and edit (or add) the account.

| Role | What they see |
| --- | --- |
| **User** (default for self-registration) | Online Reservation (book a room, see/cancel own bookings), Restaurant, Bar, Souvenir Shop (order online) and My Orders. No staff pages, search or notifications. |
| **Receptionist** | Dashboard, Rooms, Reservations, Check-in/out, Guests, Payments, Restaurant, Bar, Souvenir, Inventory, Housekeeping, Reports |
| **Cashier** | Dashboard, Reservations, Check-in/out, Guests, Payments, Restaurant, Bar, Souvenir, Inventory |
| **Admin** | Everything, including Users and Settings |

The sidebar and page access follow the role the admin assigned. A role change applies the next time the person opens a page. The last active administrator cannot be demoted, deactivated or deleted, and admins cannot remove their own admin access.

Online reservations and orders from users arrive as **pending**. Staff confirm the down payment under Reservations, and complete or cancel online orders from the Restaurant, Bar and Souvenir pages (the **Action** column). Pending and cancelled online orders are not counted as sales until they are completed.

**Continue as guest** on the sign-in screen opens the read-only guest portal without an account.

Sign-in is checked by the server (`POST /api/login`). If no server is reachable (static hosting), accounts saved on the device are used instead.

## Features

### Operations
- **Dashboard** with live occupancy, revenue, arrivals, departure and outstanding-balance stats, charts and quick actions.
- **Rooms** with categories, room types, rates, occupancy limits and status tracking.
- **Reservations** with date-aware availability checks, automatic nights/bed charges, 50% down payment tracking, editing and cancellation.
- **Check-in** from a reservation or as a walk-in, room assignment, extra beds and folio creation.
- **Check-out** with an itemised bill, discounts, payment capture and automatic room cleaning status.
- **Payments & billing** with configurable payment methods, receipts and balances.
- **Restaurant, bar and souvenir shop** menus, orders, stock-aware sales and charge-to-room.
- **Inventory** across departments with low-stock alerts.
- **Housekeeping** schedules, assignments and room readiness.
- **Guests** with profiles, contact details, stay counts and history.
- **Reports** for revenue, reservations, occupancy, guests, payments and department sales, with CSV/PDF export and print layouts.
- **Settings** for resort details, rates, tax/service charge, notifications and payment methods.
- **Guest portal** for a read-only folio view and guest payment.

### Experience
- Modern, responsive layout for desktop, tablet and mobile.
- Live search across rooms, guests, reservations and payments.
- Role-aware navigation for Admin, Receptionist, Cashier, User and Guest.
- Accessible dialogs, focus states, keyboard shortcuts (`/` focuses search, `Esc` closes overlays), empty states and toasts.
- Optional server persistence with an on-screen sync indicator.

## Project structure

```
resort-management-system/
├── index.html               # App shell, landing page and all screens
├── server.js                # Static + JSON API server (JSON file or MySQL storage)
├── db/                      # schema.sql, mysql-store.js, password.js, validate.js, env.js
├── scripts/                 # check.js, migrate-json-to-mysql.js, test-mysql-roundtrip.js
├── package.json             # Start/check scripts (no dependencies)
├── data/
│   ├── seed.json            # Default rooms, menus, inventory and settings
│   └── db.json              # Runtime data (created on first run, git-ignored)
├── css/
│   ├── main.css             # Tokens, layout, shell and shared components
│   ├── landing.css          # Public landing page
│   ├── enhancements.css     # Modern UI layer and responsive polish
│   ├── components.css       # Buttons, badges and misc components
│   ├── dashboard.css        # Dashboard cards and charts
│   ├── forms.css            # Forms and validation
│   ├── tables.css           # Data tables
│   ├── modals.css           # Dialogs
│   └── print.css            # Receipts and report printing
├── js/
│   ├── data.js              # Dataset, localStorage cache and server sync
│   ├── auth.js              # Sessions, roles and password flows
│   ├── ui.js                # Shared UI helpers, search and accessibility
│   ├── main.js              # App shell, routing and shared utilities
│   ├── dashboard.js         # Dashboard
│   ├── rooms.js             # Rooms
│   ├── reservations.js      # Reservations and reservation payments
│   ├── checkin.js           # Check-in and walk-ins
│   ├── checkout.js          # Check-out and billing
│   ├── guests.js            # Guests
│   ├── payments.js          # Payments
│   ├── restaurant.js        # Restaurant
│   ├── bar.js               # Bar
│   ├── souvenir.js          # Souvenir shop
│   ├── inventory.js         # Inventory
│   ├── housekeeping.js      # Housekeeping
│   ├── reports.js           # Reports
│   ├── users.js             # Staff accounts
│   ├── settings.js          # Settings
│   ├── customer.js          # Online reservation, ordering and My Orders for normal users
│   ├── guest-portal.js      # Guest folio view
│   └── landing.js           # Landing page and room search
└── assets/                  # Photos, room images, menu and shop art
```

## Data and persistence

`js/data.js` is the single data gateway used by every module (an empty dataset is used until the server or the user provides data):

- `getData()` reads the browser's synchronous `localStorage` cache.
- `saveData(data)` updates the cache immediately and queues a debounced `PUT /api/data` when the server is available.
- On first run against the server, existing local data is migrated up so work is not lost. After that, the server copy is authoritative and the local copy is the offline cache.
- Server writes are atomic (temporary file + backup + rename) and serialised so rapid saves cannot race.

Sections in the dataset:

`settings`, `users`, `rooms`, `guests`, `reservations`, `checkins`, `roomAccounts`, `payments`, `foodItems`, `beverages`, `souvenirs`, `restaurantOrders`, `barOrders`, `souvenirOrders`, `inventory`, `housekeeping`, `notifications`, `activityLogs`.

### Resetting data

Use **Settings → Reset data**. It deletes all guests, reservations, payments and sales and restores the default rooms, menus and settings from `data/seed.json`. Staff accounts are kept. **Backup data** downloads the current dataset as JSON first.

## API

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/data` | Read the full dataset |
| `PUT` / `POST` | `/api/data` | Replace the dataset (validated) |
| `DELETE` | `/api/data` | Reset the dataset to `data/seed.json` |
| `POST` | `/api/login` | Validate a staff email/password (passwords are hashed) |

The data API has no authentication or TLS (only sign-in is checked, in the browser), so run it on a trusted local network and do not expose it to the public internet.

## Browser support

- Chrome / Edge 100+
- Firefox 100+
- Safari 15.4+ (the sign-in split layout uses `:has`)

## External resources (CDN)

- **Chart.js 4.4.1** – dashboard charts
- **jsPDF 2.5.1** – PDF export, loaded on first use
- **SheetJS 0.18.5** – Excel/CSV export, loaded on first use
- **Font Awesome 6.4.0** – icons
- **Google Fonts (Fraunces + Inter)** – typography

The app's own functionality does not require any npm packages.

## Customisation

- **Resort details, rates, tax and notifications:** Settings page.
- **Payment methods:** Settings → Payment methods. Added methods appear in reservation, walk-in and check-out payment menus.
- **Rooms and images:** Room Management. Rooms, the restaurant menu, the bar and the souvenir shop start empty; the administrator adds each item and uploads its picture from the form (the picture is resized in the browser and saved with the item).
- **Brand colours and spacing:** CSS custom properties at the top of `css/main.css`; the landing page accent is `--lp-accent` in `css/landing.css`.
- **Default rooms, menus and settings:** edit `data/seed.json`, then delete `data/db.json` (or use **Reset data**) to reload it. Resort name, address, phone and email shown on printed statements come from **Settings**.

## Development checks

```bash
npm run check     # node --check on every JavaScript file
node --check server.js
```

The project is plain HTML/CSS/JS with no build step.

## Troubleshooting

- **"Offline · saved on this device"** – the Node server is not running or the app was opened from a static server. Start `node server.js`; local data will migrate automatically on the next visit.
- **Charts do not render** – Chart.js is loaded from a CDN; check the network connection and the browser console.
- **Print or PDF looks empty** – allow pop-ups/print preview for the tab and check `css/print.css` is loading.
- **Data looks stale in a second tab** – tabs stay in sync through storage events; reload the tab if it was opened before a reset.

## License

This project is for educational purposes.

---

**Bakasyunan Resort & Spa** — island stays, made easy.
