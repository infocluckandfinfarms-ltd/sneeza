# Supermarket Inventory & POS System

A professional desktop-oriented supermarket **Inventory Management + Point of Sale (POS)**
system built with:

- **Frontend:** React (Vite) — clean, modern, desktop-optimized UI
- **Backend:** Python FastAPI + SQLAlchemy
- **Database:** PostgreSQL, with database **triggers** enforcing inventory rules
- **Auth:** JWT login with Administrator / Employee roles

The system runs as a local web app (backend + frontend) that you open in a browser
window on the same Windows PC — this is the standard, robust way to ship a "desktop"
business app without needing native Windows APIs. (See **"Packaging as a desktop app"**
below if you want an installable `.exe`-style shortcut.)

---

## 1. What's included

```
supermarket-pos/
├── backend/                  FastAPI + SQLAlchemy + PostgreSQL
│   ├── app/
│   │   ├── main.py           App entrypoint, CORS, router registration
│   │   ├── config.py         Settings (.env)
│   │   ├── database.py       SQLAlchemy engine/session
│   │   ├── models.py         All 9 required tables + users + audit_log
│   │   ├── schemas.py        Pydantic request/response models
│   │   ├── auth.py           JWT auth, password hashing, role checks
│   │   └── routers/          categories, suppliers, customers, products,
│   │                         purchases, sales, dashboard, reports, users, backup
│   ├── sql/
│   │   ├── triggers.sql      Automatic stock IN/OUT + overselling prevention
│   │   └── views.sql         12 reporting views
│   ├── init_db.py            Creates tables + applies triggers/views
│   ├── seed_data.py          Sample categories/suppliers/customers/products/users
│   ├── requirements.txt
│   └── .env.example
└── frontend/                 React (Vite) desktop UI
    ├── src/
    │   ├── pages/             Login, Dashboard, POS, Products, Categories,
    │   │                      Purchases, Sales, Customers, Suppliers, Reports,
    │   │                      UsersAdmin, Backup
    │   ├── components/        Layout (sidebar/topbar), ProtectedRoute
    │   ├── context/            AuthContext
    │   └── api/client.js       Axios client with JWT interceptor
    ├── package.json
    └── .env.example
```

---

## 2. Prerequisites (Windows)

1. **PostgreSQL 14+** — https://www.postgresql.org/download/windows/
   During install, remember the `postgres` superuser password, and optionally
   install the **command line tools** (`pg_dump`, `psql`) — required only if you
   want to use the in-app Backup & Restore screen.
2. **Python 3.11+** — https://www.python.org/downloads/windows/ (check "Add to PATH")
3. **Node.js 18+ LTS** — https://nodejs.org/

---

## 3. Database setup

Open **pgAdmin** or `psql` and create the database:

```sql
CREATE DATABASE supermarket_pos;
```

That's it — tables, triggers, and views are created by the Python scripts below,
not by hand.

---

## 4. Backend setup

Open PowerShell / Command Prompt:

```powershell
cd supermarket-pos\backend

python -m venv venv
venv\Scripts\activate

pip install -r requirements.txt

copy .env.example .env
```

Edit `.env` and set your real PostgreSQL password:

```
DATABASE_URL=postgresql+psycopg2://postgres:YOUR_PASSWORD@localhost:5432/supermarket_pos
SECRET_KEY=replace-with-a-long-random-string
```

Now initialize the database (creates tables, then applies `sql/triggers.sql`
and `sql/views.sql`):

```powershell
python init_db.py
python seed_data.py
```

`seed_data.py` creates two login accounts and sample catalog data:

| Username | Password    | Role          |
|----------|-------------|---------------|
| admin    | Admin@123   | Administrator |
| cashier  | Cashier@123 | Employee      |

**Change these passwords** (or create fresh accounts and disable these) before
using the system for real operations.

Start the API server:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API is now live at `http://localhost:8000`. Interactive API docs (Swagger)
are automatically available at `http://localhost:8000/docs`.

---

## 5. Frontend setup

Open a **second** PowerShell window:

```powershell
cd supermarket-pos\frontend

npm install

copy .env.example .env
```

`.env` already points to `http://localhost:8000` by default — only change it
if your backend runs elsewhere.

Run the app:

```powershell
npm run dev
```

Open the printed URL (default `http://localhost:5173`) in a browser (Chrome/Edge)
maximized on the PC used at the till. Log in with the seeded `admin` account.

For daily/production use, build a static bundle instead of running the dev
server:

```powershell
npm run build
npm run preview       -- or serve the dist/ folder with any static file server
```

---

## 6. How the automatic inventory logic works

This is enforced at the **database level** with PostgreSQL trigger functions
(`backend/sql/triggers.sql`), so stock stays correct no matter what inserts
the rows:

- **`purchase_items` INSERT** → a trigger increases `products.quantity` and
  writes an `IN` row to `stock_movements`.
- **`sale_items` INSERT** → a `BEFORE INSERT` trigger checks that enough stock
  exists; if not, it raises a database error (the whole sale transaction is
  rolled back) — this is what prevents overselling. On success it decreases
  `products.quantity` and writes an `OUT` row to `stock_movements`.
- **Cancellations** (full sale/purchase, via the "Cancel" buttons in the UI,
  admin-only) are handled in the FastAPI layer: stock is reversed and a
  compensating `stock_movements` row is written, while the original sale/purchase
  record is kept (status `cancelled`) for reporting and audit history.

---

## 7. Reports & Dashboard

All report data is served from SQL views defined in `backend/sql/views.sql`:
current stock, stock valuation, low stock, out of stock, sales summary,
daily sales, monthly sales, purchase summary, profit report, best-selling
products, supplier purchase history, customer purchase history. The **Reports**
page in the app lets you switch between them; the **Dashboard** page shows the
key totals/alerts at a glance.

---

## 8. Roles & permissions

- **Administrator:** everything, including deleting/deactivating records,
  cancelling sales & purchases, managing users, and database backup/restore.
- **Employee:** day-to-day operation — POS checkout, adding products/customers/
  suppliers/purchases, viewing reports. Cannot cancel sales/purchases, delete
  records, or manage users.

Every login and every create/update/delete/cancel action is written to the
`audit_log` table, viewable by admins under Reports → Audit Log (via
`GET /api/reports/audit-log`).

---

## 9. Backup & restore

The **Backup & Restore** screen (admin only) shells out to `pg_dump` / `psql`,
so those PostgreSQL command-line tools must be installed and on the Windows
PATH. Backups are plain `.sql` dumps stored in `backend/backups/` and can be
downloaded from the UI. For production use, also schedule an OS-level backup
(e.g. Windows Task Scheduler running `pg_dump` nightly) rather than relying
solely on manual clicks.

---

## 10. Packaging as a desktop app (optional)

For a true one-click desktop experience on Windows without opening a terminal:

1. Create a `.bat` file that activates the venv, starts uvicorn, waits a moment,
   then opens the frontend URL in the default browser (or in `--app=` mode in
   Chrome/Edge for a borderless "app window" look):
   ```bat
   start /min cmd /c "cd backend && venv\Scripts\activate && uvicorn app.main:app --port 8000"
   timeout /t 3
   start msedge --app=http://localhost:5173
   ```
2. Alternatively, wrap the built frontend (`npm run build`) and the backend
   together with a tool like **PyInstaller** (backend) + **Electron** or
   **PyWebView** (frontend shell) if you need a signed, installable `.exe`.
   That packaging step is a separate project from this codebase and can be
   added once the web app above is verified working end-to-end.

---

## 11. Troubleshooting

- **"password authentication failed"** — check the password in `DATABASE_URL`
  inside `backend/.env` matches your PostgreSQL superuser/user password.
- **CORS errors in the browser console** — make sure `FRONTEND_ORIGIN` in
  `backend/.env` matches the URL shown by `npm run dev` (default
  `http://localhost:5173`).
- **"Insufficient stock" errors on sale** — this is the trigger working as
  designed; check the product's current stock on the Products page.
- **Triggers/views missing after a schema change** — re-run
  `python init_db.py`; it's safe to re-run (uses `CREATE OR REPLACE` /
  `DROP ... IF EXISTS` throughout).
