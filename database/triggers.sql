-- ==============================================================================
-- DATABASE TRIGGERS
-- Safe to run directly in Supabase SQL Editor
-- ==============================================================================

DROP TRIGGER IF EXISTS trg_admins_update ON admins;
CREATE TRIGGER trg_admins_update
    BEFORE UPDATE ON admins
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

DROP TRIGGER IF EXISTS trg_employees_update ON employees;
CREATE TRIGGER trg_employees_update
    BEFORE UPDATE ON employees
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

DROP TRIGGER IF EXISTS trg_attendance_update ON attendance;
CREATE TRIGGER trg_attendance_update
    BEFORE UPDATE ON attendance
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

DROP TRIGGER IF EXISTS trg_payroll_update ON payroll;
CREATE TRIGGER trg_payroll_update
    BEFORE UPDATE ON payroll
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

DROP TRIGGER IF EXISTS trg_settings_update ON settings;
CREATE TRIGGER trg_settings_update
    BEFORE UPDATE ON settings
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();
