import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../common/Modal';
import { User, Mail, Phone, Building, Calendar, Fingerprint, DollarSign } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function EmployeeFormModal({ isOpen, onClose, employee, onSaved }) {
  const isEdit = !!employee;
  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      employee_id: '',
      name: '',
      phone: '',
      email: '',
      department: 'Production',
      address: '',
      joining_date: new Date().toISOString().split('T')[0],
      fingerprint_id: '',
      salary_type: 'monthly',
      daily_salary: '',
      monthly_salary: '',
      status: 'active'
    }
  });

  const salaryType = watch('salary_type');

  useEffect(() => {
    if (employee) {
      reset({
        employee_id: employee.employee_id || '',
        name: employee.name || '',
        phone: employee.phone || '',
        email: employee.email || '',
        department: employee.department || 'Production',
        address: employee.address || '',
        joining_date: employee.joining_date || new Date().toISOString().split('T')[0],
        fingerprint_id: employee.fingerprint_id || '',
        salary_type: employee.salary_type || 'monthly',
        daily_salary: employee.daily_salary || '',
        monthly_salary: employee.monthly_salary || '',
        status: employee.status || 'active'
      });
    } else {
      reset({
        employee_id: '',
        name: '',
        phone: '',
        email: '',
        department: 'Production',
        address: '',
        joining_date: new Date().toISOString().split('T')[0],
        fingerprint_id: '',
        salary_type: 'monthly',
        daily_salary: '',
        monthly_salary: '',
        status: 'active'
      });

      // Auto-fetch next fingerprint ID
      if (isOpen) {
        api.get('/employees/next-fingerprint-id')
          .then(res => {
            if (res.data.success && res.data.nextFingerprintId) {
              setValue('fingerprint_id', res.data.nextFingerprintId);
            }
          })
          .catch(console.error);
      }
    }
  }, [employee, isOpen, reset, setValue]);

  const onSubmit = async (data) => {
    try {
      if (isEdit) {
        const res = await api.put(`/employees/${employee.id}`, data);
        if (res.data.success) {
          toast.success('Employee updated successfully');
          onSaved();
          onClose();
        }
      } else {
        const res = await api.post('/employees', data);
        if (res.data.success) {
          toast.success('Employee created successfully');
          onSaved();
          onClose();
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save employee');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit Employee (${employee?.employee_id})` : 'Register New Employee'}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Row 1: ID & Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Employee ID *
            </label>
            <div className="relative">
              <input
                type="text"
                disabled={isEdit}
                placeholder="e.g. EMP006"
                {...register('employee_id', { required: 'Employee ID is required' })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:opacity-60"
              />
            </div>
            {errors.employee_id && <p className="text-xs text-red-500 mt-1">{errors.employee_id.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Rohan Verma"
              {...register('name', { required: 'Name is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
          </div>
        </div>

        {/* Row 2: Phone & Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Phone Number
            </label>
            <input
              type="text"
              placeholder="+91 98765 00000"
              {...register('phone')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              placeholder="employee@apex.com"
              {...register('email')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Row 3: Department & Joining Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Department *
            </label>
            <select
              {...register('department', { required: true })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="Production">Production</option>
              <option value="Quality Assurance">Quality Assurance</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Logistics">Logistics</option>
              <option value="Packaging">Packaging</option>
              <option value="Administration">Administration</option>
              <option value="Sales & Retail">Sales & Retail</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Joining Date
            </label>
            <input
              type="date"
              {...register('joining_date')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Row 4: Fingerprint ID & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Fingerprint Sensor Slot ID (1 - 127)
            </label>
            <input
              type="number"
              min="1"
              max="127"
              placeholder="e.g. 6"
              {...register('fingerprint_id')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            <p className="text-[11px] text-slate-400 mt-1">Assign slot for ESP32 optical sensor matching.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Employment Status
            </label>
            <select
              {...register('status')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="terminated">Terminated</option>
            </select>
          </div>
        </div>

        {/* Row 5: Salary Configuration */}
        <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-slate-800/40 border border-blue-100 dark:border-slate-700/50 space-y-3">
          <label className="block text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wider">
            Payroll & Wage Configuration
          </label>

          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="radio"
                value="monthly"
                {...register('salary_type')}
                className="text-blue-600 focus:ring-blue-500"
              />
              Monthly Salary
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="radio"
                value="daily"
                {...register('salary_type')}
                className="text-blue-600 focus:ring-blue-500"
              />
              Daily Wage
            </label>
          </div>

          {salaryType === 'monthly' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Fixed Monthly Salary (₹ / $) *
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="e.g. 35000"
                {...register('monthly_salary')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">Per-day wage will be automatically derived based on working days.</p>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Daily Wage Rate (₹ / $) *
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="e.g. 950"
                {...register('daily_salary')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">Calculated as: Total Present Days × Daily Wage.</p>
            </div>
          )}
        </div>

        {/* Row 6: Address */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Residential Address
          </label>
          <textarea
            rows="2"
            placeholder="Address details..."
            {...register('address')}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/30 transition-all disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Employee'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
