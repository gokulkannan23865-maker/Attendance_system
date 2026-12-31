import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { getSupabase, isSupabaseConfigured } from '../config/supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../../data');
const LOCAL_DB_FILE = path.join(DATA_DIR, 'local_db.json');
const SHIFT_LEAVE_FILE = path.join(DATA_DIR, 'shift_and_leave_config.json');

// Initial seed data with verified bcrypt hash for admin123
const getInitialSeed = () => {
  const adminHashedPassword = bcrypt.hashSync('admin123', 10);
  const todayStr = new Date().toISOString().split('T')[0];

  return {
    admins: [
      {
        id: 'adm-001',
        name: 'System Administrator',
        email: 'admin@system.com',
        password: adminHashedPassword,
        role: 'admin',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ],
    settings: {
      id: 'set-001',
      company_name: 'Apex Industrial Solutions Ltd.',
      company_address: '42 Industrial Estate, Phase II, New Delhi, India',
      company_phone: '+91 98765 43210',
      company_email: 'admin@apexindustrial.com',
      work_start_time: '09:00',
      work_end_time: '18:00',
      grace_period_mins: 15,
      half_day_hours: 4.0,
      full_day_hours: 8.0,
      default_monthly_working_days: 26,
      currency: '₹',
      device_api_key: 'esp32_biometric_device_secret_2026',
      updated_at: new Date().toISOString()
    },
    employees: [
      {
        id: 'emp-uuid-1',
        employee_id: 'EMP001',
        name: 'Rajesh Sharma',
        phone: '+91 98111 22233',
        email: 'rajesh.sharma@apex.com',
        department: 'Production',
        address: 'A-12 Sector 4, Noida',
        joining_date: '2023-01-15',
        fingerprint_id: 1,
        salary_type: 'monthly',
        daily_salary: 0,
        monthly_salary: 35000,
        status: 'active',
        profile_photo: '',
        created_at: '2023-01-15T09:00:00Z',
        updated_at: new Date().toISOString()
      },
      {
        id: 'emp-uuid-2',
        employee_id: 'EMP002',
        name: 'Priya Patel',
        phone: '+91 98222 33344',
        email: 'priya.patel@apex.com',
        department: 'Quality Assurance',
        address: 'B-45 Mohan Co-op, New Delhi',
        joining_date: '2023-03-20',
        fingerprint_id: 2,
        salary_type: 'monthly',
        daily_salary: 0,
        monthly_salary: 38000,
        status: 'active',
        profile_photo: '',
        created_at: '2023-03-20T09:00:00Z',
        updated_at: new Date().toISOString()
      },
      {
        id: 'emp-uuid-3',
        employee_id: 'EMP003',
        name: 'Amit Kumar',
        phone: '+91 98333 44455',
        email: 'amit.kumar@apex.com',
        department: 'Maintenance',
        address: 'C-109 Okhla Phase 1',
        joining_date: '2023-06-10',
        fingerprint_id: 3,
        salary_type: 'daily',
        daily_salary: 950,
        monthly_salary: 0,
        status: 'active',
        profile_photo: '',
        created_at: '2023-06-10T09:00:00Z',
        updated_at: new Date().toISOString()
      },
      {
        id: 'emp-uuid-4',
        employee_id: 'EMP004',
        name: 'Sunita Rao',
        phone: '+91 98444 55566',
        email: 'sunita.rao@apex.com',
        department: 'Logistics',
        address: 'House 56, Faridabad',
        joining_date: '2023-08-01',
        fingerprint_id: 4,
        salary_type: 'daily',
        daily_salary: 900,
        monthly_salary: 0,
        status: 'active',
        profile_photo: '',
        created_at: '2023-08-01T09:00:00Z',
        updated_at: new Date().toISOString()
      },
      {
        id: 'emp-uuid-5',
        employee_id: 'EMP005',
        name: 'Vikram Singh',
        phone: '+91 98555 66677',
        email: 'vikram.singh@apex.com',
        department: 'Production',
        address: 'Plot 88, Gurugram',
        joining_date: '2024-01-10',
        fingerprint_id: 5,
        salary_type: 'monthly',
        daily_salary: 0,
        monthly_salary: 42000,
        status: 'active',
        profile_photo: '',
        created_at: '2024-01-10T09:00:00Z',
        updated_at: new Date().toISOString()
      }
    ],
    attendance: [
      {
        id: 'att-001',
        employee_id: 'EMP001',
        date: todayStr,
        check_in: `${todayStr}T08:55:00.000Z`,
        check_out: `${todayStr}T18:05:00.000Z`,
        working_hours: 9.17,
        status: 'Present',
        is_late: false,
        is_early_leave: false,
        method: 'biometric',
        remarks: 'Ontime Biometric Punch',
        created_at: `${todayStr}T08:55:00.000Z`,
        updated_at: `${todayStr}T18:05:00.000Z`
      },
      {
        id: 'att-002',
        employee_id: 'EMP002',
        date: todayStr,
        check_in: `${todayStr}T09:25:00.000Z`,
        check_out: null,
        working_hours: 0,
        status: 'Late',
        is_late: true,
        is_early_leave: false,
        method: 'biometric',
        remarks: 'Late punch at 09:25',
        created_at: `${todayStr}T09:25:00.000Z`,
        updated_at: `${todayStr}T09:25:00.000Z`
      },
      {
        id: 'att-003',
        employee_id: 'EMP003',
        date: todayStr,
        check_in: `${todayStr}T08:45:00.000Z`,
        check_out: null,
        working_hours: 0,
        status: 'Present',
        is_late: false,
        is_early_leave: false,
        method: 'biometric',
        remarks: 'Biometric Check-In',
        created_at: `${todayStr}T08:45:00.000Z`,
        updated_at: `${todayStr}T08:45:00.000Z`
      },
      {
        id: 'att-004',
        employee_id: 'EMP004',
        date: todayStr,
        check_in: `${todayStr}T09:05:00.000Z`,
        check_out: `${todayStr}T13:10:00.000Z`,
        working_hours: 4.08,
        status: 'Half Day',
        is_late: false,
        is_early_leave: true,
        method: 'manual',
        remarks: 'Left at 13:10 (Half Day)',
        created_at: `${todayStr}T09:05:00.000Z`,
        updated_at: `${todayStr}T13:10:00.000Z`
      }
    ],
    payroll: []
  };
};

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Read local DB
const readLocalDB = () => {
  try {
    if (!fs.existsSync(LOCAL_DB_FILE)) {
      const initial = getInitialSeed();
      fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(initial, null, 2));
      return initial;
    }
    const data = fs.readFileSync(LOCAL_DB_FILE, 'utf-8');
    const parsed = JSON.parse(data);
    // Ensure admin password matches admin123
    if (parsed.admins && parsed.admins[0] && !bcrypt.compareSync('admin123', parsed.admins[0].password)) {
      parsed.admins[0].password = bcrypt.hashSync('admin123', 10);
      fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(parsed, null, 2));
    }
    return parsed;
  } catch (err) {
    console.error('Error reading local DB:', err);
    return getInitialSeed();
  }
};

// Write local DB
const writeLocalDB = (data) => {
  try {
    fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error writing local DB:', err);
  }
};

const isUUID = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || ''));

const readShiftLeaveConfig = () => {
  const defaults = { shop_leave_days: ['Sunday'], employeeShifts: {} };
  try {
    if (!fs.existsSync(SHIFT_LEAVE_FILE)) {
      fs.writeFileSync(SHIFT_LEAVE_FILE, JSON.stringify(defaults, null, 2));
      return defaults;
    }
    return { ...defaults, ...JSON.parse(fs.readFileSync(SHIFT_LEAVE_FILE, 'utf-8')) };
  } catch (err) {
    return defaults;
  }
};

const writeShiftLeaveConfig = (cfg) => {
  try {
    fs.writeFileSync(SHIFT_LEAVE_FILE, JSON.stringify(cfg, null, 2));
  } catch (err) {
    console.error('Error writing shift/leave config:', err);
  }
};

const attachEmployeeShift = (emp, cfg) => {
  if (!emp) return emp;
  const shift = cfg.employeeShifts?.[emp.employee_id];
  return {
    ...emp,
    entry_time: shift?.entry_time || emp.entry_time || '09:00',
    exit_time: shift?.exit_time || emp.exit_time || '18:00',
    work_type: shift?.work_type || emp.work_type || 'full_time'
  };
};

export const dbService = {
  isRemote: () => isSupabaseConfigured(),

  // --------------------------------------------------------------------------
  // ADMINS
  // --------------------------------------------------------------------------
  async findAdminByEmail(email) {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await getSupabase()
          .from('admins')
          .select('*')
          .eq('email', email.toLowerCase())
          .maybeSingle();

        if (!error && data) {
          return data;
        }
        if (error) {
          console.warn('[Database] Supabase findAdminByEmail error, checking fallback:', error.message);
        }
      } catch (err) {
        console.warn('[Database] Remote connection warning in findAdminByEmail:', err.message);
      }
    }
    const db = readLocalDB();
    return db.admins.find(a => a.email.toLowerCase() === email.toLowerCase()) || null;
  },

  async findAdminById(id) {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await getSupabase()
          .from('admins')
          .select('id, name, email, role, created_at')
          .eq('id', id)
          .maybeSingle();

        if (!error && data) return data;
      } catch (err) {
        console.warn('[Database] Remote warning in findAdminById:', err.message);
      }
    }
    const db = readLocalDB();
    const admin = db.admins.find(a => a.id === id);
    if (!admin) return null;
    const { password, ...rest } = admin;
    return rest;
  },

  async createAdmin(adminData) {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await getSupabase()
          .from('admins')
          .insert([adminData])
          .select()
          .single();
        if (!error && data) return data;
      } catch (err) {
        console.warn('[Database] Remote error createAdmin, saving locally:', err.message);
      }
    }
    const db = readLocalDB();
    const newAdmin = {
      id: `adm-${Date.now()}`,
      ...adminData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.admins.push(newAdmin);
    writeLocalDB(db);
    return newAdmin;
  },

  // --------------------------------------------------------------------------
  // SETTINGS
  // --------------------------------------------------------------------------
  async getSettings() {
    const cfg = readShiftLeaveConfig();
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await getSupabase()
          .from('settings')
          .select('*')
          .limit(1)
          .maybeSingle();
        if (!error && data) {
          return { ...data, shop_leave_days: cfg.shop_leave_days || data.shop_leave_days || ['Sunday'] };
        }
      } catch (err) {
        console.warn('[Database] Remote warning getSettings:', err.message);
      }
    }
    const db = readLocalDB();
    return { ...db.settings, shop_leave_days: cfg.shop_leave_days || ['Sunday'] };
  },

  async updateSettings(settingsData) {
    const { shop_leave_days, ...dbSettingsData } = settingsData;
    const cfg = readShiftLeaveConfig();
    if (Array.isArray(shop_leave_days)) {
      cfg.shop_leave_days = shop_leave_days;
      writeShiftLeaveConfig(cfg);
    }

    if (isSupabaseConfigured()) {
      try {
        const existing = await this.getSettings();
        let res;
        if (existing && existing.id) {
          res = await getSupabase()
            .from('settings')
            .update(dbSettingsData)
            .eq('id', existing.id)
            .select()
            .single();
        } else {
          res = await getSupabase()
            .from('settings')
            .insert([dbSettingsData])
            .select()
            .single();
        }
        if (!res.error && res.data) {
          return { ...res.data, shop_leave_days: cfg.shop_leave_days };
        }
      } catch (err) {
        console.warn('[Database] Remote warning updateSettings:', err.message);
      }
    }
    const db = readLocalDB();
    db.settings = { ...db.settings, ...dbSettingsData, updated_at: new Date().toISOString() };
    writeLocalDB(db);
    return { ...db.settings, shop_leave_days: cfg.shop_leave_days };
  },

  // --------------------------------------------------------------------------
  // EMPLOYEES
  // --------------------------------------------------------------------------
  async getEmployees(filter = {}) {
    const cfg = readShiftLeaveConfig();
    if (isSupabaseConfigured()) {
      try {
        let query = getSupabase().from('employees').select('*').order('created_at', { ascending: false });
        if (filter.status) query = query.eq('status', filter.status);
        if (filter.department) query = query.eq('department', filter.department);
        if (filter.salary_type) query = query.eq('salary_type', filter.salary_type);
        const { data, error } = await query;
        if (!error && data && data.length > 0) return data.map(e => attachEmployeeShift(e, cfg));
      } catch (err) {
        console.warn('[Database] Remote warning getEmployees:', err.message);
      }
    }
    const db = readLocalDB();
    let result = [...db.employees];
    if (filter.status) result = result.filter(e => e.status === filter.status);
    if (filter.department) result = result.filter(e => e.department.toLowerCase() === filter.department.toLowerCase());
    if (filter.salary_type) result = result.filter(e => e.salary_type === filter.salary_type);
    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(e =>
        e.name.toLowerCase().includes(q) ||
        e.employee_id.toLowerCase().includes(q) ||
        (e.phone && e.phone.includes(q)) ||
        (e.department && e.department.toLowerCase().includes(q))
      );
    }
    return result.map(e => attachEmployeeShift(e, cfg));
  },

  async getEmployeeById(id) {
    const cfg = readShiftLeaveConfig();
    if (isSupabaseConfigured()) {
      try {
        const col = isUUID(id) ? 'id' : 'employee_id';
        const { data, error } = await getSupabase()
          .from('employees')
          .select('*')
          .eq(col, id)
          .maybeSingle();
        if (!error && data) return attachEmployeeShift(data, cfg);
      } catch (err) {
        console.warn('[Database] Remote warning getEmployeeById:', err.message);
      }
    }
    const db = readLocalDB();
    const emp = db.employees.find(e => e.id === id || e.employee_id === id) || null;
    return attachEmployeeShift(emp, cfg);
  },

  async getEmployeeByFingerprintId(fingerprintId) {
    const cfg = readShiftLeaveConfig();
    const fid = parseInt(fingerprintId, 10);
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await getSupabase()
          .from('employees')
          .select('*')
          .eq('fingerprint_id', fid)
          .maybeSingle();
        if (!error && data) return attachEmployeeShift(data, cfg);
      } catch (err) {
        console.warn('[Database] Remote warning getEmployeeByFingerprintId:', err.message);
      }
    }
    const db = readLocalDB();
    const emp = db.employees.find(e => parseInt(e.fingerprint_id, 10) === fid) || null;
    return attachEmployeeShift(emp, cfg);
  },

  async getNextFingerprintId() {
    const employees = await this.getEmployees();
    const usedIds = new Set(employees.map(e => e.fingerprint_id).filter(id => id != null));
    for (let i = 1; i <= 127; i++) {
      if (!usedIds.has(i)) return i;
    }
    return usedIds.size + 1;
  },

  async createEmployee(employeeData) {
    const { entry_time, exit_time, work_type, ...dbEmpData } = employeeData;
    const cfg = readShiftLeaveConfig();
    if (entry_time || exit_time || work_type) {
      cfg.employeeShifts[employeeData.employee_id] = {
        entry_time: entry_time || '09:00',
        exit_time: exit_time || '18:00',
        work_type: work_type || 'full_time'
      };
      writeShiftLeaveConfig(cfg);
    }

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await getSupabase()
          .from('employees')
          .insert([dbEmpData])
          .select()
          .single();
        if (!error && data) return attachEmployeeShift(data, cfg);
      } catch (err) {
        console.warn('[Database] Remote warning createEmployee, saving locally:', err.message);
      }
    }
    const db = readLocalDB();
    const newEmp = {
      id: `emp-uuid-${Date.now()}`,
      ...employeeData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.employees.unshift(newEmp);
    writeLocalDB(db);
    return attachEmployeeShift(newEmp, cfg);
  },

  async updateEmployee(id, updateData) {
    const { entry_time, exit_time, work_type, ...dbUpdateData } = updateData;
    const cfg = readShiftLeaveConfig();
    const existingEmp = await this.getEmployeeById(id);
    if (existingEmp && (entry_time !== undefined || exit_time !== undefined || work_type !== undefined)) {
      const prev = cfg.employeeShifts[existingEmp.employee_id] || {};
      cfg.employeeShifts[existingEmp.employee_id] = {
        entry_time: entry_time || prev.entry_time || '09:00',
        exit_time: exit_time || prev.exit_time || '18:00',
        work_type: work_type || prev.work_type || 'full_time'
      };
      writeShiftLeaveConfig(cfg);
    }

    if (isSupabaseConfigured()) {
      try {
        const col = isUUID(id) ? 'id' : 'employee_id';
        const { data, error } = await getSupabase()
          .from('employees')
          .update(dbUpdateData)
          .eq(col, id)
          .select()
          .single();
        if (!error && data) return attachEmployeeShift(data, cfg);
      } catch (err) {
        console.warn('[Database] Remote warning updateEmployee:', err.message);
      }
    }
    const db = readLocalDB();
    const idx = db.employees.findIndex(e => e.id === id || e.employee_id === id);
    if (idx === -1) return null;
    db.employees[idx] = {
      ...db.employees[idx],
      ...updateData,
      updated_at: new Date().toISOString()
    };
    writeLocalDB(db);
    return attachEmployeeShift(db.employees[idx], cfg);
  },

  async deleteEmployee(id) {
    if (isSupabaseConfigured()) {
      try {
        const col = isUUID(id) ? 'id' : 'employee_id';
        await getSupabase()
          .from('employees')
          .delete()
          .eq(col, id);
      } catch (err) {
        console.warn('[Database] Remote warning deleteEmployee:', err.message);
      }
    }
    const db = readLocalDB();
    const emp = db.employees.find(e => e.id === id || e.employee_id === id);
    if (!emp) return false;
    db.employees = db.employees.filter(e => e.id !== id && e.employee_id !== id);
    db.attendance = db.attendance.filter(a => a.employee_id !== emp.employee_id);
    db.payroll = (db.payroll || []).filter(p => p.employee_id !== emp.employee_id);
    writeLocalDB(db);
    return true;
  },

  // --------------------------------------------------------------------------
  // ATTENDANCE
  // --------------------------------------------------------------------------
  async getAttendanceRecord(employee_id, date) {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await getSupabase()
          .from('attendance')
          .select('*')
          .eq('employee_id', employee_id)
          .eq('date', date)
          .maybeSingle();
        if (!error && data) return data;
      } catch (err) {
        console.warn('[Database] Remote warning getAttendanceRecord:', err.message);
      }
    }
    const db = readLocalDB();
    return db.attendance.find(a => a.employee_id === employee_id && a.date === date) || null;
  },

  async getAttendanceList(filter = {}) {
    if (isSupabaseConfigured()) {
      try {
        let query = getSupabase()
          .from('attendance')
          .select('*, employees:employee_id(name, department, profile_photo, salary_type)')
          .order('date', { ascending: false });

        if (filter.date) query = query.eq('date', filter.date);
        if (filter.startDate && filter.endDate) {
          query = query.gte('date', filter.startDate).lte('date', filter.endDate);
        }
        if (filter.status) query = query.eq('status', filter.status);
        if (filter.employee_id) query = query.eq('employee_id', filter.employee_id);

        const { data, error } = await query;
        if (!error && data) return data;
      } catch (err) {
        console.warn('[Database] Remote warning getAttendanceList:', err.message);
      }
    }
    const db = readLocalDB();
    let records = [...db.attendance];

    if (filter.date) {
      records = records.filter(a => a.date === filter.date);
    }
    if (filter.startDate && filter.endDate) {
      records = records.filter(a => a.date >= filter.startDate && a.date <= filter.endDate);
    }
    if (filter.status) {
      records = records.filter(a => a.status === filter.status);
    }
    if (filter.employee_id) {
      records = records.filter(a => a.employee_id === filter.employee_id);
    }

    return records.map(r => {
      const emp = db.employees.find(e => e.employee_id === r.employee_id);
      return {
        ...r,
        employees: emp ? {
          name: emp.name,
          department: emp.department,
          profile_photo: emp.profile_photo,
          salary_type: emp.salary_type
        } : null
      };
    }).sort((a, b) => new Date(b.created_at || b.date) - new Date(a.created_at || a.date));
  },

  async saveAttendanceRecord(record) {
    if (isSupabaseConfigured()) {
      try {
        const existing = await this.getAttendanceRecord(record.employee_id, record.date);
        let res;
        if (existing && existing.id) {
          res = await getSupabase()
            .from('attendance')
            .update(record)
            .eq('id', existing.id)
            .select()
            .single();
        } else {
          res = await getSupabase()
            .from('attendance')
            .insert([record])
            .select()
            .single();
        }
        if (!res.error && res.data) return res.data;
      } catch (err) {
        console.warn('[Database] Remote warning saveAttendanceRecord:', err.message);
      }
    }
    const db = readLocalDB();
    const idx = db.attendance.findIndex(a => a.employee_id === record.employee_id && a.date === record.date);
    if (idx !== -1) {
      db.attendance[idx] = {
        ...db.attendance[idx],
        ...record,
        updated_at: new Date().toISOString()
      };
      writeLocalDB(db);
      return db.attendance[idx];
    } else {
      const newRecord = {
        id: `att-${Date.now()}`,
        ...record,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      db.attendance.unshift(newRecord);
      writeLocalDB(db);
      return newRecord;
    }
  },

  async deleteAttendanceRecord(id) {
    if (isSupabaseConfigured()) {
      try {
        await getSupabase().from('attendance').delete().eq('id', id);
      } catch (err) {
        console.warn('[Database] Remote warning deleteAttendanceRecord:', err.message);
      }
    }
    const db = readLocalDB();
    db.attendance = db.attendance.filter(a => a.id !== id);
    writeLocalDB(db);
    return true;
  },

  // --------------------------------------------------------------------------
  // PAYROLL
  // --------------------------------------------------------------------------
  async getPayrollList(filter = {}) {
    if (isSupabaseConfigured()) {
      try {
        let query = getSupabase()
          .from('payroll')
          .select('*, employees:employee_id(name, department, phone, salary_type, daily_salary, monthly_salary)')
          .order('year', { ascending: false })
          .order('month', { ascending: false });

        if (filter.month) query = query.eq('month', parseInt(filter.month, 10));
        if (filter.year) query = query.eq('year', parseInt(filter.year, 10));
        if (filter.employee_id) query = query.eq('employee_id', filter.employee_id);
        if (filter.status) query = query.eq('status', filter.status);

        const { data, error } = await query;
        if (!error && data) return data;
      } catch (err) {
        console.warn('[Database] Remote warning getPayrollList:', err.message);
      }
    }
    const db = readLocalDB();
    let records = [...(db.payroll || [])];
    if (filter.month) records = records.filter(p => p.month === parseInt(filter.month, 10));
    if (filter.year) records = records.filter(p => p.year === parseInt(filter.year, 10));
    if (filter.employee_id) records = records.filter(p => p.employee_id === filter.employee_id);
    if (filter.status) records = records.filter(p => p.status === filter.status);

    return records.map(p => {
      const emp = db.employees.find(e => e.employee_id === p.employee_id);
      return {
        ...p,
        employees: emp ? {
          name: emp.name,
          department: emp.department,
          phone: emp.phone,
          salary_type: emp.salary_type,
          daily_salary: emp.daily_salary,
          monthly_salary: emp.monthly_salary
        } : null
      };
    });
  },

  async getPayrollRecord(employee_id, month, year) {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await getSupabase()
          .from('payroll')
          .select('*, employees:employee_id(*)')
          .eq('employee_id', employee_id)
          .eq('month', month)
          .eq('year', year)
          .maybeSingle();
        if (!error && data) return data;
      } catch (err) {
        console.warn('[Database] Remote warning getPayrollRecord:', err.message);
      }
    }
    const db = readLocalDB();
    const p = (db.payroll || []).find(x => x.employee_id === employee_id && x.month === month && x.year === year);
    if (!p) return null;
    const emp = db.employees.find(e => e.employee_id === p.employee_id);
    return { ...p, employees: emp || null };
  },

  async savePayrollRecord(record) {
    if (isSupabaseConfigured()) {
      try {
        const existing = await this.getPayrollRecord(record.employee_id, record.month, record.year);
        let res;
        if (existing && existing.id) {
          res = await getSupabase()
            .from('payroll')
            .update(record)
            .eq('id', existing.id)
            .select()
            .single();
        } else {
          res = await getSupabase()
            .from('payroll')
            .insert([record])
            .select()
            .single();
        }
        if (!res.error && res.data) return res.data;
      } catch (err) {
        console.warn('[Database] Remote warning savePayrollRecord:', err.message);
      }
    }
    const db = readLocalDB();
    if (!db.payroll) db.payroll = [];
    const idx = db.payroll.findIndex(p => p.employee_id === record.employee_id && p.month === record.month && p.year === record.year);
    if (idx !== -1) {
      db.payroll[idx] = {
        ...db.payroll[idx],
        ...record,
        updated_at: new Date().toISOString()
      };
      writeLocalDB(db);
      return db.payroll[idx];
    } else {
      const newRec = {
        id: `pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        ...record,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      db.payroll.push(newRec);
      writeLocalDB(db);
      return newRec;
    }
  },

  async updatePayrollStatus(id, status, paymentDate = null, paymentMethod = 'Bank Transfer') {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await getSupabase()
          .from('payroll')
          .update({
            status,
            payment_date: paymentDate || (status === 'Paid' ? new Date().toISOString().split('T')[0] : null),
            payment_method: paymentMethod
          })
          .eq('id', id)
          .select()
          .single();
        if (!error && data) return data;
      } catch (err) {
        console.warn('[Database] Remote warning updatePayrollStatus:', err.message);
      }
    }
    const db = readLocalDB();
    const idx = (db.payroll || []).findIndex(p => p.id === id);
    if (idx === -1) return null;
    db.payroll[idx].status = status;
    db.payroll[idx].payment_date = paymentDate || (status === 'Paid' ? new Date().toISOString().split('T')[0] : null);
    db.payroll[idx].payment_method = paymentMethod;
    db.payroll[idx].updated_at = new Date().toISOString();
    writeLocalDB(db);
    return db.payroll[idx];
  }
};
