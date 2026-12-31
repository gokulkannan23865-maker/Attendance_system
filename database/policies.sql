-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES & GRANTS
-- Safe to run directly in Supabase SQL Editor
-- ==============================================================================

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Full access for service role on admins" ON admins;
DROP POLICY IF EXISTS "Full access for service role on employees" ON employees;
DROP POLICY IF EXISTS "Full access for service role on attendance" ON attendance;
DROP POLICY IF EXISTS "Full access for service role on payroll" ON payroll;
DROP POLICY IF EXISTS "Full access for service role on settings" ON settings;

CREATE POLICY "Full access for service role on admins" ON admins FOR ALL USING (true);
CREATE POLICY "Full access for service role on employees" ON employees FOR ALL USING (true);
CREATE POLICY "Full access for service role on attendance" ON attendance FOR ALL USING (true);
CREATE POLICY "Full access for service role on payroll" ON payroll FOR ALL USING (true);
CREATE POLICY "Full access for service role on settings" ON settings FOR ALL USING (true);

GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO postgres, anon, authenticated, service_role;
