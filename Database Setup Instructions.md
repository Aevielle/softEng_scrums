# Database Setup Instructions

Follow these steps to set up your local database, configure environment variables, and run migrations without using Docker.

1. Environment Setup (.env)

   1. Environment Setup

   1. For Database Setup (Root Directory):
      Create a `.env` file in the main project root directory with your database connection credentials (used by `migrate.js`):

      ```env
      DB_HOST=your_supabase_host_here
      DB_PORT=5432
      DB_NAME=postgres
      DB_USER=your_db_user
      DB_PASSWORD=your_db_password
      ```

   2. For Web App Frontend:
      
      Navigate to the `web` folder and copy `web/.env.example` to `web/.env.local` to set up the frontend Supabase keys (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_TEST_TABLE`).

      (Note: Never upload or commit your .env or .env.local files to GitHub to keep your credentials safe.)




2. Install Dependencies:

   Before running the migration script, make sure all required packages are installed by running this command in your terminal:

        npm install

3. Run Migrations:

   To create all the required database tables automatically, run this command in your terminal:
   
         node database/migrate.js

Note: The migration script is fully idempotent. You can re-run it multiple times safely without encountering database errors.

## Summary of Database Setup

### 1. S1-DBA-02: HOPE Base Tables & Sample Data (`005_hope_base_tables_and_sample_data.sql`)
- **What it does:** Builds the core HOPE system tables (`employee`, `department`, `job`, `jobHistory`, `customer`, `sales`, `salesDetail`, `product`, `payment`, and `priceHist`) and populates the initial sample data.
- **Idempotency:** The original `HopeDB_audit.sql` contained `DROP TABLE` statements that would wipe data if re-executed. This script has been modified to handle existing tables safely so running it multiple times will not delete or duplicate existing data.
- **Audit Logging Scope:** The original audit log functionality from Sir's SQL script was extracted and is managed separately under S1-DBA-06.

### 2. S1-DBA-03: User Accounts & Permissions (`002_user_permissions_setup.sql`)
- **What it does:** Creates the authentication and permission tables (`app_user`, `role`, `module`, rights catalogue, and `user_permission`).
- **Key Features:**
  - `app_user` contains fields for first name, last name, unique email, password hash, role, and a `blocked` flag.
  - `user_permission` implements **soft delete** functionality (marking records as inactive rather than permanently removing rows).
- **Idempotency:** Safe to run multiple times without corrupting existing structures.

### 3. S1-DBA-06: Audit Logging & User Tracking System (`006_s1_dba_06_audit_log.sql`)
- **What it does:** Tracks table modifications (`ADD`, `EDIT`, `DELETE`) and logs *who* performed each action via the `audit_user()` session function and `trg_audit_log` triggers.
- **Session User Context:** Reads the user ID from `app.current_user_id`. When testing triggers manually in the Supabase SQL Editor, set the current session user beforehand:
  ```sql
  SET LOCAL app.current_user_id = '1';

### 4. S2-DBA-01: Active Customer & Product Views & Indexes (`008_s2_dba_01_active_views_and_indexes.sql`)
- **Views:** Added `public.v_active_customers` and `public.v_active_products` for customer and product list screens (used by `S2-DEV-01` and `S2-DEV-04`).
- **Indexes:** Added search and filter indexes on `customer` (`custname`, `payterm`) and `product` (`description`, `unit`).

### 5. S3-DBA-06: HR Indexes (`018_s3_dba_06_hr_indexes.sql`)

- Indexes: Added 8 idempotent (CREATE INDEX IF NOT EXISTS) indexes across employee, department, job, and jobhistory for active records (is_deleted = false), dates, and history lookups.

### Manual Backup & Restore (pg_dump / pg_restore)
Use these step-by-step commands to back up the public schema from a source database and restore it into a target or test database using PostgreSQL 17 client tools. No shell (.sh) scripts are needed.

### 1. Prerequisites

   Before running any commands, prepare the following:

- **PostgreSQL 17 Client Tools**: Install PostgreSQL 17 so `pg_dump` and `pg_restore` are available.

   - On Windows (PowerShell), you can install it using `winget`:

          winget install PostgreSQL.PostgreSQL.17

   - After installing, close and reopen your terminal so the commands are recognized. If `pg_dump` or `pg_restore` is still not found, call the full path directly:

      - `C:\Program Files\PostgreSQL\17\bin\pg_dump.exe`
      - `C:\Program Files\PostgreSQL\17\bin\pg_restore.exe`

   - **Database Connection Strings**: Prepare both `<SOURCE_CONNECTION_STRING>` (for backing up) and `<TARGET_CONNECTION_STRING>` (for restoring). Remove the `<` and `>` brackets when pasting your actual connection string.

   - `pg_trgm` **Extension (If Using Trigram Indexes)**: If the database uses trigram indexes (`gin_trgm_ops`), enable `pg_trgm` in the target database (`public` schema):

         CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;
      (Note: When running `pg_restore` with `--clean`, PostgreSQL may display a notice/error that `public` schema cannot be dropped because `pg_trgm` depends on it, or that `public` already exists. Those messages are expected and safe to ignore.)

### 2. Backup from Source Database
Run `pg_dump` to create a custom-format backup archive (`hr_db_backup.dump`) from the public schema:

      pg_dump "<SOURCE_CONNECTION_STRING>" --format=custom --no-owner --no-acl --schema=public --file=hr_db_backup.dump

      
   What each flag does:

- --format=custom: Saves a compressed archive file compatible with pg_restore.

- --no-owner: Skips restoring object ownership so you avoid role/owner errors on another database.

- --no-acl: Skips restoring access privileges (GRANT/REVOKE) that may differ across environments.

- --schema=public: Backs up only objects and data inside the public schema.

- --file=hr_db_backup.dump: Writes the output to hr_db_backup.dump in your current directory.


Check that the backup file exists and is not empty (0 bytes):

      (Get-Item .\hr_db_backup.dump).Length

### 3. Restore to Target / Test Database
Run `pg_restore` to load `hr_db_backup.dump` into your target or test database:

      pg_restore --dbname="<TARGET_CONNECTION_STRING>" --no-owner --no-privileges --clean --if-exists .\hr_db_backup.dump
What each flag does:

- `--dbname="<TARGET_CONNECTION_STRING>"`: Connects directly to the target database.

- `--no-owner` and `--no-privileges`: Prevents owner and privilege conflicts on the target database.

- `--clean --if-exists`: Drops existing matching objects before recreating them, without failing if an object does not exist yet.

(Note: On a fresh target database, `does not exist` messages during `DROP` statements are normal.)

### 4. Verification
After restoring, run these SQL queries in your target database SQL editor to confirm the data and indexes are present:

1. **Check table row counts:**

         SELECT 'department' AS tbl, COUNT(*) FROM department
         UNION ALL SELECT 'job', COUNT(*) FROM job 
         UNION ALL SELECT 'employee', COUNT(*) FROM employe
         UNION ALL SELECT 'jobhistory', COUNT(*) FROM jobhistory;
   Confirm that the row counts match the expected data from the source database.

2. **Check indexes (`idx_*`):**

         SELECT tablename, indexname
         FROM pg_indexes
         WHERE schemaname = 'public'
         AND indexname LIKE 'idx_%'
         ORDER BY tablename, indexname;
   Confirm that your `idx_*` indexes (including any trigram indexes) are listed in the results.