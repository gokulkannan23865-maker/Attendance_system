import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../common/Modal';
import api from '../../services/api';
import toast from 'react-hot-toast';

// Helper: Convert 24h "HH:MM" -> { hour: "09", minute: "00", period: "AM" }
const to12HourParts = (time24 = '09:00') => {
  const [hStr = '09', mStr = '00'] = String(time24).split(':');
  let h = parseInt(hStr, 10);
  if (isNaN(h)) h = 9;
  const period = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return {
    hour: String(h12).padStart(2, '0'),
    minute: String(parseInt(mStr, 10) || 0).padStart(2, '0'),
    period
  };
};

// Helper: Convert { hour, minute, period } -> 24h "HH:MM"
const to24HourString = ({ hour, minute, period }) => {
  let h = parseInt(hour, 10) || 12;
  if (period === 'AM') {
    if (h === 12) h = 0;
  } else {
    if (h !== 12) h += 12;
  }
  return `${String(h).padStart(2, '0')}:${String(parseInt(minute, 10) || 0).padStart(2, '0')}`;
};

const HOURS_12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTES_LIST = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

export default function EmployeeFormModal({ isOpen, onClose, employee, onSaved }) {
  const isEdit = !!employee;

  const [entryParts, setEntryParts] = useState(to12HourParts('09:00'));
  const [exitParts, setExitParts] = useState(to12HourParts('18:00'));

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      employee_id: '',
      name: '',
      phone: '',
      joining_date: new Date().toISOString().split('T')[0],
      fingerprint_id: '',
      work_type: 'full_time',
      salary_type: 'monthly',
      daily_salary: '',
      monthly_salary: ''
    }
  });

  const salaryType = watch('salary_type');

  useEffect(() => {
    if (employee) {
      reset({
        employee_id: employee.employee_id || '',
        name: employee.name || '',
        phone: employee.phone || '',
        joining_date: employee.joining_date || new Date().toISOString().split('T')[0],
        fingerprint_id: employee.fingerprint_id || '',
        work_type: employee.work_type || 'full_time',
        salary_type: employee.salary_type || 'monthly',
        daily_salary: employee.daily_salary || '',
        monthly_salary: employee.monthly_salary || ''
      });
      setEntryParts(to12HourParts(employee.entry_time || '09:00'));
      setExitParts(to12HourParts(employee.exit_time || '18:00'));
    } else {
      reset({
        employee_id: '',
        name: '',
        phone: '',
        joining_date: new Date().toISOString().split('T')[0],
        fingerprint_id: '',
        work_type: 'full_time',
        salary_type: 'monthly',
        daily_salary: '',
        monthly_salary: ''
      });
      setEntryParts(to12HourParts('09:00'));
      setExitParts(to12HourParts('18:00'));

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
    const payload = {
      ...data,
      entry_time: to24HourString(entryParts),
      exit_time: to24HourString(exitParts),
      status: employee?.status || 'active'
    };

    try {
      if (isEdit) {
        const res = await api.put(`/employees/${employee.id}`, payload);
        if (res.data.success) {
          toast.success('Employee updated successfully');
          onSaved();
          onClose();
        }
      } else {
        const res = await api.post('/employees', payload);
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
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
              Employee ID *
            </label>
            <input
              type="text"
              disabled={isEdit}
              placeholder="e.g. EMP006"
              {...register('employee_id', { required: 'Employee ID is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none disabled:opacity-60"
            />
            {errors.employee_id && <p className="text-xs text-red-500 mt-1">{errors.employee_id.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Rohan Verma"
              {...register('name', { required: 'Name is required' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
          </div>
        </div>

        {/* Row 2: Phone & Joining Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
              Phone Number
            </label>
            <input
              type="text"
              placeholder="+91 98765 00000"
              {...register('phone')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
              Joining Date
            </label>
            <input
              type="date"
              {...register('joining_date')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Row 3: Fingerprint ID & Work Type (Full Time / Part Time) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
              Fingerprint Sensor Slot ID (1 - 127)
            </label>
            <input
              type="number"
              min="1"
              max="127"
              placeholder="e.g. 6"
              {...register('fingerprint_id')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
            <p className="text-[11px] text-stone-400 mt-1">Assign slot for ESP32 optical sensor matching.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
              Work Type (Full Time / Part Time) *
            </label>
            <select
              {...register('work_type')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
            >
              <option value="full_time">Full Time</option>
              <option value="part_time">Part Time</option>
            </select>
          </div>
        </div>

        {/* Row 4: Required Entry & Exit Time with AM / PM */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
              Required Entry Time (Shift In) *
            </label>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={entryParts.hour}
                onChange={(e) => setEntryParts(p => ({ ...p, hour: e.target.value }))}
                className="px-2.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                {HOURS_12.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              <select
                value={entryParts.minute}
                onChange={(e) => setEntryParts(p => ({ ...p, minute: e.target.value }))}
                className="px-2.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                {MINUTES_LIST.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <select
                value={entryParts.period}
                onChange={(e) => setEntryParts(p => ({ ...p, period: e.target.value }))}
                className="px-2.5 py-2.5 rounded-xl border border-amber-400/50 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-sm font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </div>
            <p className="text-[11px] text-stone-400 mt-1">Used to detect late arrival.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
              Required Exit Time (Shift Out) *
            </label>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={exitParts.hour}
                onChange={(e) => setExitParts(p => ({ ...p, hour: e.target.value }))}
                className="px-2.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                {HOURS_12.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              <select
                value={exitParts.minute}
                onChange={(e) => setExitParts(p => ({ ...p, minute: e.target.value }))}
                className="px-2.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                {MINUTES_LIST.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <select
                value={exitParts.period}
                onChange={(e) => setExitParts(p => ({ ...p, period: e.target.value }))}
                className="px-2.5 py-2.5 rounded-xl border border-amber-400/50 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-sm font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </div>
            <p className="text-[11px] text-stone-400 mt-1">Used to detect early leave.</p>
          </div>
        </div>

        {/* Row 5: Salary Configuration */}
        <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-stone-800/40 border border-amber-100 dark:border-stone-700/50 space-y-3">
          <label className="block text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider">
            Payroll & Wage Configuration
          </label>

          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm font-medium text-stone-700 dark:text-stone-200 cursor-pointer">
              <input
                type="radio"
                value="monthly"
                {...register('salary_type')}
                className="text-amber-600 focus:ring-amber-500"
              />
              Monthly Salary
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-stone-700 dark:text-stone-200 cursor-pointer">
              <input
                type="radio"
                value="daily"
                {...register('salary_type')}
                className="text-amber-600 focus:ring-amber-500"
              />
              Daily Wage
            </label>
          </div>

          {salaryType === 'monthly' ? (
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1">
                Fixed Monthly Salary (₹ / $) *
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="e.g. 35000"
                {...register('monthly_salary')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
              <p className="text-[11px] text-stone-400 mt-1">Per-day wage will be automatically derived based on working days.</p>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1">
                Daily Wage Rate (₹ / $) *
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="e.g. 950"
                {...register('daily_salary')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-800 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
              <p className="text-[11px] text-stone-400 mt-1">Calculated as: Total Present Days × Daily Wage.</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100 dark:border-stone-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-stone-950 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 shadow-lg shadow-amber-500/25 transition-all disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Employee'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
