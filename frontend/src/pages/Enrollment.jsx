import React, { useState, useEffect } from 'react';
import {
  Fingerprint,
  Cpu,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function Enrollment() {
  const [employees, setEmployees] = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [fingerprintSlot, setFingerprintSlot] = useState(1);
  const [loading, setLoading] = useState(false);
  const [enrollmentState, setEnrollmentState] = useState({
    active: false,
    stage: 'idle', // idle, waiting_for_device, place_finger, remove_finger, place_again, stored, success, failed
    message: 'Ready to begin biometric enrollment'
  });

  const { socket, enrollmentStatus, deviceStatus } = useSocket();

  // Load employees and next suggested fingerprint ID
  const loadData = async () => {
    try {
      const [empRes, nextFpRes] = await Promise.all([
        api.get('/employees'),
        api.get('/employees/next-fingerprint-id')
      ]);

      if (empRes.data.success) {
        setEmployees(empRes.data.data);
        if (empRes.data.data.length > 0 && !selectedEmpId) {
          setSelectedEmpId(empRes.data.data[0].employee_id);
        }
      }

      if (nextFpRes.data.success) {
        setFingerprintSlot(nextFpRes.data.nextFingerprintId || 1);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load employee list');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Listen to live enrollment updates from Socket.IO (either from ESP32 or simulation)
  useEffect(() => {
    if (enrollmentStatus) {
      setEnrollmentState({
        active: enrollmentStatus.active,
        stage: enrollmentStatus.stage,
        message: enrollmentStatus.message || ''
      });

      if (enrollmentStatus.stage === 'success') {
        toast.success(enrollmentStatus.message || 'Fingerprint enrolled successfully!');
        loadData();
      } else if (enrollmentStatus.stage === 'failed') {
        toast.error(enrollmentStatus.message || 'Enrollment failed');
      }
    }
  }, [enrollmentStatus]);

  // Fallback HTTP polling while an enrollment is active (in case Socket.IO reconnects)
  useEffect(() => {
    if (!enrollmentState.active) return;

    const timer = setInterval(async () => {
      try {
        const res = await api.get('/hardware/enroll/status');
        const st = res.data?.enrollment;
        if (!st) return;

        if (!st.active && (st.stage === 'success' || st.stage === 'failed' || st.stage === 'cancelled')) {
          setEnrollmentState({
            active: false,
            stage: st.stage,
            message: st.message || ''
          });
          if (st.stage === 'success') {
            toast.success(st.message || 'Fingerprint enrolled successfully!');
            loadData();
          } else if (st.stage === 'failed') {
            toast.error(st.message || 'Enrollment failed');
          }
        }
      } catch {
        // Ignore transient polling errors
      }
    }, 2000);

    return () => clearInterval(timer);
  }, [enrollmentState.active]);

  const handleStartEnrollment = async (e) => {
    e.preventDefault();
    if (!selectedEmpId || !fingerprintSlot) {
      toast.error('Please choose an employee and valid fingerprint slot.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/hardware/enroll/start', {
        employee_id: selectedEmpId,
        fingerprint_id: fingerprintSlot
      });

      if (res.data.success) {
        setEnrollmentState({
          active: true,
          stage: 'waiting_for_device',
          message: `Command dispatched. Waiting for ESP32 device on slot #${fingerprintSlot}...`
        });
        toast.success(`Enrollment initiated for slot #${fingerprintSlot}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start enrollment');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEnrollment = async () => {
    try {
      await api.post('/hardware/enroll/cancel');
      setEnrollmentState({
        active: false,
        stage: 'idle',
        message: 'Enrollment cancelled'
      });
      toast.success('Enrollment cancelled');
    } catch (err) {
      toast.error('Error cancelling enrollment');
    }
  };

  const selectedEmp = employees.find(e => e.employee_id === selectedEmpId);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-stone-800 dark:text-white tracking-tight">
            Biometric Fingerprint Enrollment
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Register employee fingerprints onto ESP32 R307/AS608 sensor and sync with Supabase
          </p>
        </div>

        {/* Device Status Banner */}
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs">
          <Cpu className="w-4 h-4 text-amber-500" />
          <span className="font-semibold text-stone-700 dark:text-stone-300">ESP32 Status:</span>
          <span className={`font-bold ${deviceStatus.isOnline ? 'text-emerald-500' : 'text-amber-500'}`}>
            {deviceStatus.isOnline ? 'Online & Listening' : 'Waiting on Standby'}
          </span>
        </div>
      </div>

      {/* Main Glassmorphic Card */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* Left Form: Select Employee & Slot */}
        <div className="md:col-span-2 glass-card rounded-3xl p-6 bg-white/80 dark:bg-stone-900/80 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 shadow-sm space-y-5">
          <div className="flex items-center gap-2 text-sm font-bold text-stone-800 dark:text-white pb-3 border-b border-stone-100 dark:border-stone-800">
            <UserCheck className="w-4 h-4 text-amber-600" />
            <span>Enrollment Parameters</span>
          </div>

          <form onSubmit={handleStartEnrollment} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                Target Employee *
              </label>
              <select
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                disabled={enrollmentState.active}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none disabled:opacity-50"
              >
                {employees.map((emp) => (
                  <option key={emp.employee_id} value={emp.employee_id}>
                    {emp.name} ({emp.employee_id}) {emp.fingerprint_id ? `[Slot #${emp.fingerprint_id}]` : '[Unassigned]'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                Sensor Memory Slot (1 - 127) *
              </label>
              <input
                type="number"
                min="1"
                max="127"
                value={fingerprintSlot}
                onChange={(e) => setFingerprintSlot(parseInt(e.target.value, 10) || 1)}
                disabled={enrollmentState.active}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none disabled:opacity-50"
              />
              <p className="text-[11px] text-stone-400 mt-1">
                Next free slot was auto-suggested to avoid collision.
              </p>
            </div>

            {selectedEmp && (
              <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-stone-800/40 border border-amber-100 dark:border-stone-700/60 text-xs space-y-1">
                <p className="font-bold text-stone-800 dark:text-white">{selectedEmp.name}</p>
                <p className="text-stone-500 dark:text-stone-400">ID: {selectedEmp.employee_id}</p>
                <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                  {selectedEmp.fingerprint_id ? `Currently bound to slot #${selectedEmp.fingerprint_id}` : 'No fingerprint currently assigned'}
                </p>
              </div>
            )}

            <div className="pt-2 space-y-2">
              {!enrollmentState.active ? (
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl font-bold text-xs text-stone-950 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 shadow-lg shadow-amber-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Fingerprint className="w-4 h-4" />
                  <span>Start Hardware Enrollment</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCancelEnrollment}
                  className="w-full py-3 px-4 rounded-xl font-bold text-xs text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-800 transition-all"
                >
                  Cancel Current Enrollment
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right Panel: Live Visual Enrollment Stage Wizard */}
        <div className="md:col-span-3 glass-card rounded-3xl p-6 bg-white/80 dark:bg-stone-900/80 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 dark:border-stone-800">
              <h3 className="text-base font-bold text-stone-800 dark:text-white">
                Biometric Registration Pipeline
              </h3>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                enrollmentState.stage === 'success'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                  : enrollmentState.active
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 animate-pulse'
                  : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
              }`}>
                {enrollmentState.stage.replace('_', ' ')}
              </span>
            </div>

            {/* Visual Fingerprint Scanner Graphic */}
            <div className="py-8 flex flex-col items-center justify-center text-center">
              <div className="relative">
                <div className={`w-28 h-28 rounded-full flex items-center justify-center transition-all duration-500 ${
                  enrollmentState.stage === 'success'
                    ? 'bg-emerald-500/20 text-emerald-500 ring-8 ring-emerald-500/10'
                    : enrollmentState.stage === 'place_finger' || enrollmentState.stage === 'place_again'
                    ? 'bg-amber-500/20 text-amber-500 ring-8 ring-amber-500/20 animate-pulse'
                    : enrollmentState.stage === 'remove_finger'
                    ? 'bg-amber-500/20 text-amber-500 ring-8 ring-amber-500/20'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-400'
                }`}>
                  <Fingerprint className="w-14 h-14" />
                </div>
              </div>

              <h4 className="text-base font-bold text-stone-800 dark:text-white mt-5">
                {enrollmentState.stage === 'success' ? 'Fingerprint Registered Successfully!' :
                 enrollmentState.stage === 'place_finger' ? 'Step 1: Place Finger on Optical Prism' :
                 enrollmentState.stage === 'remove_finger' ? 'Remove Finger from Sensor' :
                 enrollmentState.stage === 'place_again' ? 'Step 2: Place SAME Finger Again' :
                 enrollmentState.active ? 'Awaiting Sensor Interaction...' : 'Scanner Ready'}
              </h4>

              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-sm">
                {enrollmentState.message || 'Follow the instructions on the 16x2 LCD display or trigger test mode.'}
              </p>
            </div>
          </div>

          {/* Workflow Step Tracker */}
          <div className="grid grid-cols-4 gap-2 pt-4 border-t border-stone-100 dark:border-stone-800 text-center">
            <div className={`p-2.5 rounded-xl border text-xs font-semibold ${
              enrollmentState.stage !== 'idle'
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400'
                : 'bg-stone-50 dark:bg-stone-800/40 border-stone-200/50 dark:border-stone-700/50 text-stone-400'
            }`}>
              1. Initialize
            </div>
            <div className={`p-2.5 rounded-xl border text-xs font-semibold ${
              ['place_finger', 'remove_finger', 'place_again', 'success'].includes(enrollmentState.stage)
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400'
                : 'bg-stone-50 dark:bg-stone-800/40 border-stone-200/50 dark:border-stone-700/50 text-stone-400'
            }`}>
              2. Scan 1
            </div>
            <div className={`p-2.5 rounded-xl border text-xs font-semibold ${
              ['place_again', 'success'].includes(enrollmentState.stage)
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400'
                : 'bg-stone-50 dark:bg-stone-800/40 border-stone-200/50 dark:border-stone-700/50 text-stone-400'
            }`}>
              3. Scan 2
            </div>
            <div className={`p-2.5 rounded-xl border text-xs font-semibold ${
              enrollmentState.stage === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400'
                : 'bg-stone-50 dark:bg-stone-800/40 border-stone-200/50 dark:border-stone-700/50 text-stone-400'
            }`}>
              4. Linked
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
