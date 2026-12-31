-- ==============================================================================
-- REPORTING VIEWS
-- Safe to run directly in Supabase SQL Editor
-- ==============================================================================

CREATE OR REPLACE VIEW v_daily_attendance_summary AS
SELECT
    a.date,
    COUNT(*) AS total_marked,
    COUNT(*) FILTER (WHERE a.status = 'Present') AS present_count,
    COUNT(*) FILTER (WHERE a.status = 'Late' OR a.is_late = TRUE) AS late_count,
    COUNT(*) FILTER (WHERE a.status = 'Half Day') AS half_day_count,
    COUNT(*) FILTER (WHERE a.status = 'Absent') AS absent_count,
    COALESCE(ROUND(AVG(a.working_hours), 2), 0) AS avg_working_hours
FROM attendance a
GROUP BY a.date
ORDER BY a.date DESC;

CREATE OR REPLACE VIEW v_monthly_payroll_summary AS
SELECT
    p.year,
    p.month,
    COUNT(*) AS total_employees,
    COALESCE(SUM(p.net_salary), 0) AS total_net_salary,
    COALESCE(SUM(p.net_salary) FILTER (WHERE p.status = 'Paid'), 0) AS paid_salary,
    COALESCE(SUM(p.net_salary) FILTER (WHERE p.status = 'Pending'), 0) AS pending_salary
FROM payroll p
GROUP BY p.year, p.month
ORDER BY p.year DESC, p.month DESC;
