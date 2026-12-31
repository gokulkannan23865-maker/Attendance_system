import { dbService } from '../services/dbService.js';

export const getEmployees = async (req, res, next) => {
  try {
    const { search, department, status, salary_type, page = 1, limit = 50 } = req.query;

    const employees = await dbService.getEmployees({
      search,
      department,
      status,
      salary_type
    });

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedEmployees = employees.slice(startIndex, startIndex + limitNum);

    res.json({
      success: true,
      data: paginatedEmployees,
      pagination: {
        total: employees.length,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(employees.length / limitNum)
      }
    });
  } catch (err) {
    next(err);
  }
};

export const getEmployeeById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const employee = await dbService.getEmployeeById(id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.'
      });
    }

    // Also get recent attendance for this employee
    const attendance = await dbService.getAttendanceList({ employee_id: employee.employee_id });

    res.json({
      success: true,
      data: employee,
      recentAttendance: attendance.slice(0, 10)
    });
  } catch (err) {
    next(err);
  }
};

export const getNextFingerprintId = async (req, res, next) => {
  try {
    const nextId = await dbService.getNextFingerprintId();
    res.json({
      success: true,
      nextFingerprintId: nextId
    });
  } catch (err) {
    next(err);
  }
};

export const createEmployee = async (req, res, next) => {
  try {
    const {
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
      entry_time,
      exit_time,
      work_type = 'full_time',
      status = 'active',
      profile_photo
    } = req.body;

    if (!employee_id || !name || !salary_type) {
      return res.status(400).json({
        success: false,
        message: 'Employee ID, Name, and Salary Type are required.'
      });
    }

    // Check duplicate employee ID
    const existingEmp = await dbService.getEmployeeById(employee_id);
    if (existingEmp) {
      return res.status(400).json({
        success: false,
        message: `An employee with ID '${employee_id}' already exists.`
      });
    }

    // Check duplicate fingerprint ID if provided
    if (fingerprint_id) {
      const existingFp = await dbService.getEmployeeByFingerprintId(fingerprint_id);
      if (existingFp) {
        return res.status(400).json({
          success: false,
          message: `Fingerprint ID ${fingerprint_id} is already assigned to ${existingFp.name} (${existingFp.employee_id}).`
        });
      }
    }

    const employeeData = {
      employee_id: employee_id.trim().toUpperCase(),
      name: name.trim(),
      phone: phone?.trim() || null,
      email: email?.trim().toLowerCase() || null,
      department: department?.trim() || 'Juicy Hut',
      address: address?.trim() || null,
      joining_date: joining_date || new Date().toISOString().split('T')[0],
      fingerprint_id: fingerprint_id ? parseInt(fingerprint_id, 10) : null,
      salary_type,
      daily_salary: salary_type === 'daily' ? parseFloat(daily_salary) || 0 : 0,
      monthly_salary: salary_type === 'monthly' ? parseFloat(monthly_salary) || 0 : 0,
      entry_time: entry_time || '09:00',
      exit_time: exit_time || '18:00',
      work_type: work_type || 'full_time',
      status,
      profile_photo: profile_photo || null
    };

    const newEmployee = await dbService.createEmployee(employeeData);

    res.status(201).json({
      success: true,
      message: 'Employee created successfully',
      data: newEmployee
    });
  } catch (err) {
    next(err);
  }
};

export const updateEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    const employee = await dbService.getEmployeeById(id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.'
      });
    }

    // If changing fingerprint ID, check for duplicate
    if (updateData.fingerprint_id && parseInt(updateData.fingerprint_id, 10) !== employee.fingerprint_id) {
      const existingFp = await dbService.getEmployeeByFingerprintId(updateData.fingerprint_id);
      if (existingFp && existingFp.employee_id !== employee.employee_id) {
        return res.status(400).json({
          success: false,
          message: `Fingerprint ID ${updateData.fingerprint_id} is already assigned to ${existingFp.name}.`
        });
      }
    }

    // Clean numeric values
    if (updateData.fingerprint_id !== undefined) {
      updateData.fingerprint_id = updateData.fingerprint_id ? parseInt(updateData.fingerprint_id, 10) : null;
    }
    if (updateData.daily_salary !== undefined) {
      updateData.daily_salary = parseFloat(updateData.daily_salary) || 0;
    }
    if (updateData.monthly_salary !== undefined) {
      updateData.monthly_salary = parseFloat(updateData.monthly_salary) || 0;
    }

    const updated = await dbService.updateEmployee(id, updateData);

    res.json({
      success: true,
      message: 'Employee updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

export const deleteEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const employee = await dbService.getEmployeeById(id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.'
      });
    }

    await dbService.deleteEmployee(id);

    res.json({
      success: true,
      message: `Employee ${employee.name} (${employee.employee_id}) deleted successfully.`
    });
  } catch (err) {
    next(err);
  }
};
