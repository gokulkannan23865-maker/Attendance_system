-- ==============================================================================
-- SMART BIOMETRIC ATTENDANCE & PAYROLL MANAGEMENT SYSTEM
-- Supabase / PostgreSQL Schema Definition
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables in reverse dependency order if needed
DROP TABLE IF EXISTS payroll CASCADE;
DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
DROP TABLE IF EXISTS admins CASCADE;

-- ------------------------------------------------------------------------------
-- 1. ADMINS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'admin',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for admin email lookups
CREATE INDEX idx_admins_email ON admins(email);

-- ------------------------------------------------------------------------------
-- 2. EMPLOYEES TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    email VARCHAR(255),
    department VARCHAR(100) NOT NULL,
    address TEXT,
    joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
    fingerprint_id INTEGER UNIQUE,
    salary_type VARCHAR(20) NOT NULL CHECK (salary_type IN ('daily', 'monthly')),
    daily_salary NUMERIC(10, 2) DEFAULT 0.00,
    monthly_salary NUMERIC(10, 2) DEFAULT 0.00,
    entry_time TIME DEFAULT '09:00:00',
    exit_time TIME DEFAULT '18:00:00',
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'terminated')),
    profile_photo TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for employee search and filtering
CREATE INDEX idx_employees_employee_id ON employees(employee_id);
CREATE INDEX idx_employees_fingerprint_id ON employees(fingerprint_id);
CREATE INDEX idx_employees_department ON employees(department);
CREATE INDEX idx_employees_status ON employees(status);

-- ------------------------------------------------------------------------------
-- 3. ATTENDANCE TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id VARCHAR(50) NOT NULL REFERENCES employees(employee_id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    check_in TIMESTAMPTZ,
    check_out TIMESTAMPTZ,
    working_hours NUMERIC(5, 2) DEFAULT 0.00,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Present', 'Late', 'Half Day', 'Absent')),
    is_late BOOLEAN DEFAULT FALSE,
    is_early_leave BOOLEAN DEFAULT FALSE,
    method VARCHAR(20) DEFAULT 'biometric' CHECK (method IN ('biometric', 'manual', 'rfid')),
    remarks TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_employee_date UNIQUE (employee_id, date)
);

-- Indexes for fast attendance querying & reporting
CREATE INDEX idx_attendance_date ON attendance(date);
CREATE INDEX idx_attendance_emp_date ON attendance(employee_id, date);
CREATE INDEX idx_attendance_status ON attendance(status);

-- ------------------------------------------------------------------------------
-- 4. PAYROLL TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE payroll (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id VARCHAR(50) NOT NULL REFERENCES employees(employee_id) ON DELETE CASCADE,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    year INTEGER NOT NULL,
    salary_type VARCHAR(20) NOT NULL,
    base_salary NUMERIC(10, 2) NOT NULL,
    working_days INTEGER NOT NULL DEFAULT 30,
    present_days NUMERIC(4, 1) NOT NULL DEFAULT 0,
    absent_days NUMERIC(4, 1) NOT NULL DEFAULT 0,
    half_days NUMERIC(4, 1) NOT NULL DEFAULT 0,
    calculated_salary NUMERIC(10, 2) NOT NULL DEFAULT 0,
    bonus NUMERIC(10, 2) DEFAULT 0.00,
    deductions NUMERIC(10, 2) DEFAULT 0.00,
    net_salary NUMERIC(10, 2) NOT NULL DEFAULT 0,
    status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Paid')),
    payment_date DATE,
    payment_method VARCHAR(50) DEFAULT 'Bank Transfer',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_employee_payroll_month_year UNIQUE (employee_id, month, year)
);

-- Indexes for payroll lookups
CREATE INDEX idx_payroll_emp_month_year ON payroll(employee_id, month, year);
CREATE INDEX idx_payroll_status ON payroll(status);

-- ------------------------------------------------------------------------------
-- 5. SETTINGS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name VARCHAR(255) DEFAULT 'Apex Industrial Solutions',
    company_address TEXT DEFAULT 'Plot 42, Industrial Zone, New Delhi, India',
    company_phone VARCHAR(50) DEFAULT '+91 98765 43210',
    company_email VARCHAR(255) DEFAULT 'admin@apexindustry.com',
    work_start_time TIME DEFAULT '09:00:00',
    work_end_time TIME DEFAULT '18:00:00',
    grace_period_mins INTEGER DEFAULT 15,
    half_day_hours NUMERIC(4, 2) DEFAULT 4.00,
    full_day_hours NUMERIC(4, 2) DEFAULT 8.00,
    default_monthly_working_days INTEGER DEFAULT 26,
    shop_leave_days JSONB DEFAULT '["Sunday"]'::jsonb,
    currency VARCHAR(10) DEFAULT '₹',
    device_api_key VARCHAR(255) DEFAULT 'esp32_biometric_device_secret_2026',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- TRIGGER FOR UPDATING TIMESTAMPS
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_admins_update BEFORE UPDATE ON admins FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_employees_update BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_attendance_update BEFORE UPDATE ON attendance FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_payroll_update BEFORE UPDATE ON payroll FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_settings_update BEFORE UPDATE ON settings FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- ------------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- In production, protect tables; for backend server role, service_role bypasses RLS
-- ------------------------------------------------------------------------------
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Allow full access to authenticated service role
CREATE POLICY "Full access for service role on admins" ON admins FOR ALL USING (true);
CREATE POLICY "Full access for service role on employees" ON employees FOR ALL USING (true);
CREATE POLICY "Full access for service role on attendance" ON attendance FOR ALL USING (true);
CREATE POLICY "Full access for service role on payroll" ON payroll FOR ALL USING (true);
CREATE POLICY "Full access for service role on settings" ON settings FOR ALL USING (true);

-- Grant full privileges to standard Supabase roles
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO postgres, anon, authenticated, service_role;
