# Supabase PostgreSQL Database Setup

This folder contains the complete SQL suite for Supabase PostgreSQL.

## Files
1. `schema.sql` — Tables (`admins`, `employees`, `attendance`, `payroll`, `settings`), constraints, triggers, and RLS.
2. `seed.sql` — Default admin (`admin@system.com` / `admin123`), default settings, and initial sample records.
3. `functions.sql` — Timestamp trigger function & working hours helper.
4. `indexes.sql` — Query performance indexes.
5. `triggers.sql` — `BEFORE UPDATE` timestamp triggers.
6. `policies.sql` — Row Level Security (RLS) policies and role grants.
7. `views.sql` — Reporting views (`v_daily_attendance_summary`, `v_monthly_payroll_summary`).

## Setup in Supabase SQL Editor
1. Open your Supabase project -> **SQL Editor** -> **+ New query**.
2. Run `schema.sql` first.
3. Run `seed.sql` to create the default Admin and settings.
4. (Optional) Run `functions.sql`, `indexes.sql`, `triggers.sql`, `policies.sql`, and `views.sql` individually if updating an existing database.
