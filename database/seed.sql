-- ==============================================================================
-- SMART BIOMETRIC ATTENDANCE & PAYROLL MANAGEMENT SYSTEM
-- Seed Data for Initial Setup
-- ==============================================================================

-- 1. Insert Default Settings
INSERT INTO settings (
    id,
    company_name,
    company_address,
    company_phone,
    company_email,
    work_start_time,
    work_end_time,
    grace_period_mins,
    half_day_hours,
    full_day_hours,
    default_monthly_working_days,
    currency,
    device_api_key
) VALUES (
    gen_random_uuid(),
    'Apex Industrial Solutions Ltd.',
    '42 Industrial Estate, Phase II, New Delhi, India',
    '+91 98765 43210',
    'contact@apexindustrial.com',
    '09:00:00',
    '18:00:00',
    15,
    4.0,
    8.0,
    26,
    '₹',
    'esp32_biometric_device_secret_2026'
) ON CONFLICT DO NOTHING;

-- 2. Insert Default Admin (Password: admin123)
-- Bcrypt hash of 'admin123'
INSERT INTO admins (
    id,
    name,
    email,
    password,
    role
) VALUES (
    gen_random_uuid(),
    'System Administrator',
    'admin@system.com',
    '$2a$10$NtFR10TZrnTZ/4WXt6IZWePmvDoN6K8BY74dnEI0CxYM.9VKoj5km', -- admin123
    'admin'
) ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password;

-- 3. Insert Sample Employees
INSERT INTO employees (
    employee_id,
    name,
    phone,
    email,
    department,
    address,
    joining_date,
    fingerprint_id,
    salary_type,
    daily_salary,
    monthly_salary,
    status
) VALUES 
('EMP001', 'Rajesh Sharma', '+91 98111 22233', 'rajesh.sharma@apex.com', 'Production', 'A-12 Sector 4, Noida', '2023-01-15', 1, 'monthly', 0, 35000.00, 'active'),
('EMP002', 'Priya Patel', '+91 98222 33344', 'priya.patel@apex.com', 'Quality Assurance', 'B-45 Mohan Co-op, New Delhi', '2023-03-20', 2, 'monthly', 0, 38000.00, 'active'),
('EMP003', 'Amit Kumar', '+91 98333 44455', 'amit.kumar@apex.com', 'Maintenance', 'C-109 Okhla Phase 1', '2023-06-10', 3, 'daily', 950.00, 0, 'active'),
('EMP004', 'Sunita Rao', '+91 98444 55566', 'sunita.rao@apex.com', 'Logistics', 'House 56, Faridabad', '2023-08-01', 4, 'daily', 900.00, 0, 'active'),
('EMP005', 'Vikram Singh', '+91 98555 66677', 'vikram.singh@apex.com', 'Production', 'Plot 88, Gurugram', '2024-01-10', 5, 'monthly', 0, 42000.00, 'active')
ON CONFLICT (employee_id) DO NOTHING;

-- 4. Insert Sample Today Attendance
INSERT INTO attendance (
    employee_id,
    date,
    check_in,
    check_out,
    working_hours,
    status,
    is_late,
    is_early_leave,
    method
) VALUES 
('EMP001', CURRENT_DATE, CURRENT_DATE + TIME '08:55:00', CURRENT_DATE + TIME '18:05:00', 9.17, 'Present', false, false, 'biometric'),
('EMP002', CURRENT_DATE, CURRENT_DATE + TIME '09:25:00', NULL, 0, 'Late', true, false, 'biometric'),
('EMP003', CURRENT_DATE, CURRENT_DATE + TIME '08:45:00', NULL, 0, 'Present', false, false, 'biometric'),
('EMP004', CURRENT_DATE, CURRENT_DATE + TIME '09:05:00', CURRENT_DATE + TIME '13:10:00', 4.08, 'Half Day', false, true, 'manual')
ON CONFLICT (employee_id, date) DO NOTHING;
