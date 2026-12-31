-- ==============================================================================
-- PERFORMANCE INDEXES
-- Safe to run multiple times in Supabase SQL Editor
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_admins_email ON admins(email);

CREATE INDEX IF NOT EXISTS idx_employees_employee_id ON employees(employee_id);
CREATE INDEX IF NOT EXISTS idx_employees_fingerprint_id ON employees(fingerprint_id);
CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department);
CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status);

CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_emp_date ON attendance(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status);

CREATE INDEX IF NOT EXISTS idx_payroll_emp_month_year ON payroll(employee_id, month, year);
CREATE INDEX IF NOT EXISTS idx_payroll_status ON payroll(status);
