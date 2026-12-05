# Database Setup Instructions

Follow these steps to set up your local database, configure environment variables, and run migrations without using Docker.

## 1. Environment Setup (.env)

### 1.1 For Database Setup (Root Directory)

Create a `.env` file in the main project root directory with your database connection credentials (used by `migrate.js`):

```env
DB_HOST=your_supabase_host_here
DB_PORT=5432
DB_NAME=postgres
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_SSL_REJECT_UNAUTHORIZED=false
```

### 1.2 For Web App Frontend

Navigate to the `web` folder and copy `web/.env.example` to `web/.env.local` to set up the frontend Supabase keys (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_TEST_TABLE`).

(Note: Never upload or commit your `.env` or `.env.local` files to GitHub to keep your credentials safe.)

## 2. Install Dependencies

Before running the migration script, make sure all required packages are installed by running this command in your terminal:

```bash
npm install
```

## 3. Run Migrations

To create all the required database tables, views, functions, and demo data automatically, run this command in your terminal:

```bash
node database/migrate.js
```

Note: The migration runner executes SQL files in `database/migrations/` sequentially (`001` through `021`) and is designed to be idempotent so re-runs do not fail or duplicate seed records. For a full clean rebuild on an existing schema, reset the `public` schema first before running `node database/migrate.js`.

---

## Summary of Database Setup

### 1. Initial Setup & Base Tables (`001`-`005`)

- **Initial Setup & Permissions (`001_initial_setup.sql`, `002_user_permissions_setup.sql`, `003_s1_dba_05_superadmin_modules_rights.sql`, `003_user_management_and_permissions.sql`, `004_create_password_reset_tokens.sql`):** Sets up base schema structures, roles, modules, user permissions (including soft delete on `user_permission`), and password reset tokens.
- **S1-DBA-02: HOPE Base Tables & Sample Data (`005_hope_base_tables_and_sample_data.sql`):** Builds the core HOPE ERP tables (`employee`, `department`, `job`, `jobhistory`, `customer`, `sales`, `salesdetail`, `product`, `payment`, and `pricehist`) and populates initial sample data without destructive table drops on re-run.

### 2. Audit Logging & Password Policy (`006`-`007`)

- **S1-DBA-06: Audit Logging & User Tracking System (`006_s1_dba_06_audit_log.sql`):** Tracks table changes (`ADD`, `EDIT`, `DELETE`) and logs the acting user via `audit_user()` and `trg_audit_log`. Set `app.current_user_id` in the session when testing triggers manually in the SQL Editor:

  ```sql
  SET LOCAL app.current_user_id = '1';
  ```

- **Password Change Flag (`007_add_must_change_password.sql`):** Adds support for tracking forced password changes on user accounts.

### 3. Active Views, Pricing, Constraints & Sales/Inventory Demo Data (`008`-`012`)

- **S2-DBA-01: Active Customer & Product Views & Indexes (`008_s2_dba_01_active_views_and_indexes.sql`):** Creates `public.v_active_customers` and `public.v_active_products` along with search and filter indexes on `customer` (`custname`, `payterm`) and `product` (`description`, `unit`).
- **S2-DBA-02: Historical Product Pricing (`009_s2_dba_02_price_as_of.sql`):** Adds `public.get_product_price_as_of(prodcode, as_of_date)` to resolve historical unit prices based on effective dates.
- **S2-DBA-03: Validation Constraints (`010_s2_dba_03_validation_constraints.sql`):** Applies data validation constraints and soft-delete / audit columns (`is_deleted`, `stamp`) across core tables.
- **S2-DBA-05: Demo Data (`011_s2_dba_05_demo_data.sql`):** Inserts idempotent synthetic demo records (such as demo customers `C-001` to `C-004` and supporting records) using conflict-safe inserts.
- **S2-DBA-06: Index Tuning (`012_s2_dba_06_index_tuning.sql`):** Adds performance indexes supporting common lookups and queries.

### 4. HR Views, Constraints, User Mapping, Delete Checks, Demo Data & Indexes (`013`-`018`)

- **S3-DBA-01: Employee Current Job View (`013_s3_dba_01_employee_current_job_view.sql`):** Creates `public.v_employee_current_job` (and supporting active views) to expose each employee's latest effective job, department, and salary as of `CURRENT_DATE`, plus `idx_jobhistory_active_empno_effdate`.
- **S3-DBA-02: Job History Unique Effective Date (`014_s3_dba_02_jobhistory_unique_effdate.sql`):** Enforces uniqueness on employee job history effective dates so duplicate effective entries are prevented.
- **S3-DBA-03: App User Employee Link (`015_s3_dba_03_app_user_empno.sql`):** Links application users (`app_user`) to employee records (`empno`).
- **S3-DBA-04: Child Delete Checks (`016_s3_dba_04_child_delete_checks.sql`):** Adds guards/checks preventing deletion or invalid state changes when dependent child records exist.
- **S3-DBA-05: HR Demo Data (`017_s3_dba_05_hr_demo_data.sql`):** Inserts idempotent synthetic demo data for `department`, `job`, `employee`, and `jobhistory`.
- **S3-DBA-06: HR Indexes (`018_s3_dba_06_hr_indexes.sql`):** Adds idempotent (`CREATE INDEX IF NOT EXISTS`) indexes across `employee`, `department`, `job`, and `jobhistory` for active records (`is_deleted = false`), dates, and history lookups.

### 5. Sales Totals, Payment Balances & Audit Log Queries (`019`-`021`)

- **S4-DBA-01: Sales Line Amounts & Sales Totals (`019_s4_dba_01_sales_totals_and_line_amounts.sql`):** Creates `public.v_sales_line_amounts` (using historical unit prices via `get_product_price_as_of`) and `public.v_sales_totals` (excluding soft-deleted lines/sales and returning `0.00` when deleted or inactive).
- **S4-DBA-02: Payment Balance Views (`020_s4_dba_02_payment_balance_view.sql`):** Creates `public.v_sale_payment_balances` and `public.v_customer_payment_balances` to calculate total sales, total payments, and remaining balances per active sale and customer.
- **S4-DBA-04: Audit Log Query (`021_s4_dba_04_audit_log_query.sql`):** Provides query support for inspecting audit log entries.

### 6. S4-DBA-03: Report Queries (`#161`)

- **What it does:** Provides the seven standard report queries for Product Master List, Active Employees, All Employees, Employee Job History, and date-range Top N reports for Top Customers, Top Products, and Top Sales.
- **Rules & Consistency:** Excludes soft-deleted rows (`is_deleted = true`) and builds on `public.v_sales_totals` and `public.v_sales_line_amounts` (`S4-DBA-01`) so Top Customers, Top Products, and Top Sales reconcile consistently for the same date range. Replace `:from_date`, `:to_date`, and `:top_n` with your target parameters when executing.

#### 1. Product Master List

```sql
SELECT
    p.prodcode,
    p.description,
    p.unit,
    p.status,
    public.get_product_price_as_of(p.prodcode, CURRENT_DATE) AS current_price
FROM public.product p
WHERE COALESCE(p.is_deleted, false) = false
ORDER BY p.prodcode;
```

#### 2. Active Employees

```sql
SELECT
    e.empno,
    e.lastname,
    e.firstname,
    e.gender,
    e.birthdate,
    e.hiredate,
    ecj.jobcode,
    ecj.current_job,
    ecj.deptcode,
    ecj.current_department,
    ecj.current_salary,
    ecj.current_effdate
FROM public.employee e
LEFT JOIN public.v_employee_current_job ecj
    ON ecj.empno = e.empno
WHERE COALESCE(e.is_deleted, false) = false
  AND e.sepdate IS NULL
ORDER BY e.empno;
```

#### 3. All Employees

```sql
SELECT
    e.empno,
    e.lastname,
    e.firstname,
    e.gender,
    e.birthdate,
    e.hiredate,
    e.sepdate,
    CASE
        WHEN e.sepdate IS NULL THEN 'Active'
        ELSE 'Separated'
    END AS employment_status,
    ecj.jobcode,
    ecj.current_job,
    ecj.deptcode,
    ecj.current_department,
    ecj.current_salary,
    ecj.current_effdate
FROM public.employee e
LEFT JOIN public.v_employee_current_job ecj
    ON ecj.empno = e.empno
WHERE COALESCE(e.is_deleted, false) = false
ORDER BY e.empno;
```

#### 4. Employee Job History

```sql
SELECT
    jh.empno,
    e.lastname,
    e.firstname,
    jh.effdate,
    jh.jobcode,
    j.jobdesc,
    jh.deptcode,
    d.deptname,
    jh.salary
FROM public.jobhistory jh
JOIN public.employee e
    ON e.empno = jh.empno
LEFT JOIN public.job j
    ON j.jobcode = jh.jobcode
   AND COALESCE(j.is_deleted, false) = false
LEFT JOIN public.department d
    ON d.deptcode = jh.deptcode
   AND COALESCE(d.is_deleted, false) = false
WHERE COALESCE(jh.is_deleted, false) = false
  AND COALESCE(e.is_deleted, false) = false
ORDER BY jh.empno, jh.effdate DESC;
```

#### 5. Top Customers (Date Range + Top N)

```sql
SELECT
    st.custno,
    c.custname,
    COUNT(DISTINCT st.transno) AS transaction_count,
    COALESCE(SUM(st.total_amount), 0.00)::numeric(12,2) AS total_sales
FROM public.v_sales_totals st
JOIN public.customer c
    ON c.custno = st.custno
WHERE COALESCE(st.is_deleted, false) = false
  AND COALESCE(c.is_deleted, false) = false
  AND st.salesdate BETWEEN :from_date AND :to_date
GROUP BY
    st.custno,
    c.custname
ORDER BY total_sales DESC, st.custno
LIMIT :top_n;
```

#### 6. Top Products (Date Range + Top N)

```sql
SELECT
    sla.prodcode,
    p.description,
    p.unit,
    COALESCE(SUM(sla.quantity), 0.00)::numeric(12,2) AS total_quantity,
    COALESCE(SUM(sla.line_amount), 0.00)::numeric(12,2) AS total_sales
FROM public.v_sales_line_amounts sla
JOIN public.product p
    ON p.prodcode = sla.prodcode
WHERE COALESCE(p.is_deleted, false) = false
  AND sla.salesdate BETWEEN :from_date AND :to_date
GROUP BY
    sla.prodcode,
    p.description,
    p.unit
ORDER BY total_sales DESC, sla.prodcode
LIMIT :top_n;
```

#### 7. Top Sales (Date Range + Top N)

```sql
SELECT
    st.transno,
    st.salesdate,
    st.custno,
    c.custname,
    st.empno,
    e.lastname || ', ' || e.firstname AS employee_name,
    st.total_amount
FROM public.v_sales_totals st
LEFT JOIN public.customer c
    ON c.custno = st.custno
   AND COALESCE(c.is_deleted, false) = false
LEFT JOIN public.employee e
    ON e.empno = st.empno
   AND COALESCE(e.is_deleted, false) = false
WHERE COALESCE(st.is_deleted, false) = false
  AND st.salesdate BETWEEN :from_date AND :to_date
ORDER BY st.total_amount DESC, st.transno
LIMIT :top_n;
```

---

## Manual Backup & Restore (pg_dump / pg_restore)

Use these step-by-step commands to back up the `public` schema from a source database and restore it into a target or test database using PostgreSQL 17 client tools. No shell (`.sh`) scripts are needed.

### 1. Prerequisites

Before running any commands, prepare the following:

- **PostgreSQL 17 Client Tools**: Install PostgreSQL 17 so `pg_dump` and `pg_restore` are available.
  - On Windows (PowerShell), you can install it using `winget`:

    ```powershell
    winget install PostgreSQL.PostgreSQL.17
    ```

  - After installing, close and reopen your terminal so the commands are recognized. If `pg_dump` or `pg_restore` is still not found, call the full path directly:
    - `C:\Program Files\PostgreSQL\17\bin\pg_dump.exe`
    - `C:\Program Files\PostgreSQL\17\bin\pg_restore.exe`
- **Database Connection Strings**: Prepare both `<SOURCE_CONNECTION_STRING>` (for backing up) and `<TARGET_CONNECTION_STRING>` (for restoring). Remove the `<` and `>` brackets when pasting your actual connection string.
- **`pg_trgm` Extension (If Using Trigram Indexes)**: If the database uses trigram indexes (`gin_trgm_ops`), enable `pg_trgm` in the target database (`public` schema):

  ```sql
  CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;
  ```

  (Note: When running `pg_restore` with `--clean`, PostgreSQL may display a notice/error that `public` schema cannot be dropped because `pg_trgm` depends on it, or that `public` already exists. Those messages are expected and safe to ignore.)

### 2. Backup from Source Database

Run `pg_dump` to create a custom-format backup archive (`hr_db_backup.dump`) from the `public` schema:

```bash
pg_dump "<SOURCE_CONNECTION_STRING>" --format=custom --no-owner --no-acl --schema=public --file=hr_db_backup.dump
```

What each flag does:

- `--format=custom`: Saves a compressed archive file compatible with `pg_restore`.
- `--no-owner`: Skips restoring object ownership so you avoid role/owner errors on another database.
- `--no-acl`: Skips restoring access privileges (`GRANT`/`REVOKE`) that may differ across environments.
- `--schema=public`: Backs up only objects and data inside the `public` schema.
- `--file=hr_db_backup.dump`: Writes the output to `hr_db_backup.dump` in your current directory.

Check that the backup file exists and is not empty (`0` bytes):

```powershell
(Get-Item .\hr_db_backup.dump).Length
```

### 3. Restore to Target / Test Database

Run `pg_restore` to load `hr_db_backup.dump` into your target or test database:

```bash
pg_restore --dbname="<TARGET_CONNECTION_STRING>" --no-owner --no-privileges --clean --if-exists .\hr_db_backup.dump
```

What each flag does:

- `--dbname="<TARGET_CONNECTION_STRING>"`: Connects directly to the target database.
- `--no-owner` and `--no-privileges`: Prevents owner and privilege conflicts on the target database.
- `--clean --if-exists`: Drops existing matching objects before recreating them, without failing if an object does not exist yet.

(Note: On a fresh target database, `does not exist` messages during `DROP` statements are normal.)

### 4. Verification

After restoring, run these SQL queries in your target database SQL editor to confirm the data and indexes are present:

1. **Check table row counts:**

   ```sql
   SELECT 'department' AS tbl, COUNT(*) FROM public.department
   UNION ALL SELECT 'job', COUNT(*) FROM public.job
   UNION ALL SELECT 'employee', COUNT(*) FROM public.employee
   UNION ALL SELECT 'jobhistory', COUNT(*) FROM public.jobhistory;
   ```

   Confirm that the row counts match the expected data from the source database.

2. **Check indexes (`idx_*`):**

   ```sql
   SELECT tablename, indexname
   FROM pg_indexes
   WHERE schemaname = 'public'
     AND indexname LIKE 'idx_%'
   ORDER BY tablename, indexname;
   ```

   Confirm that your `idx_*` indexes (including any trigram indexes) are listed in the results.