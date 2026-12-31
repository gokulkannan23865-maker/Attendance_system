import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Building,
  Clock,
  Shield,
  Save,
  CheckCircle2,
  Cpu,
  Database,
  Key,
  RefreshCw,
  Wifi,
  Download,
  Eye,
  EyeOff,
  Server
} from 'lucide-react';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function Settings() {
  const [settings, setSettings] = useState(null);
  const [hwConfig, setHwConfig] = useState({
    wifi_ssid: '',
    wifi_password: '',
    server_url: '',
    detected_local_ip: '',
    pending_sync: false
  });
  const [showWifiPass, setShowWifiPass] = useState(false);
  const [savingHw, setSavingHw] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { deviceStatus, isConnected } = useSocket();

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const [setRes, hwRes] = await Promise.all([
        api.get('/settings'),
        api.get('/hardware/config')
      ]);
      if (setRes.data.success) {
        setSettings(setRes.data.data);
      }
      if (hwRes.data.success) {
        setHwConfig(hwRes.data.data);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSaveHwConfig = async () => {
    if (!hwConfig.wifi_ssid || !hwConfig.server_url) {
      toast.error('Please enter both WiFi SSID and System Server URL');
      return;
    }
    try {
      setSavingHw(true);
      const res = await api.put('/hardware/config', {
        wifi_ssid: hwConfig.wifi_ssid,
        wifi_password: hwConfig.wifi_password,
        server_url: hwConfig.server_url
      });
      if (res.data.success) {
        setHwConfig(res.data.data);
        toast.success('WiFi & System IP saved! Ready to sync or download firmware.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save hardware network config');
    } finally {
      setSavingHw(false);
    }
  };

  const handleDownloadFirmware = async () => {
    try {
      const res = await api.get('/hardware/firmware', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'esp32_attendance_system.ino');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Configured esp32_attendance_system.ino downloaded!');
    } catch (err) {
      toast.error('Failed to download configured firmware');
    }
  };

  const handleChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.put('/settings', settings);
      if (res.data.success) {
        toast.success('System configuration saved successfully!');
        setSettings(res.data.data);
      }
    } catch (err) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSkeleton count={3} type="card" />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-stone-800 dark:text-white tracking-tight">
            System Configuration
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Configure shift timings, attendance rules, currency, and ESP32 hardware authentication
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs text-stone-950 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 shadow-lg shadow-amber-500/25 transition-all active:scale-95 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Shift Timings & Attendance Rules */}
        <div className="glass-card rounded-3xl p-6 bg-white/80 dark:bg-stone-900/80 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-stone-800 dark:text-white pb-3 border-b border-stone-100 dark:border-stone-800">
            <Clock className="w-4 h-4 text-orange-600" />
            <span>Shift Timings & Attendance Rules</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                Work Start Time (Shift In)
              </label>
              <input
                type="time"
                value={settings?.work_start_time || '09:00'}
                onChange={(e) => handleChange('work_start_time', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                Work End Time (Shift Out)
              </label>
              <input
                type="time"
                value={settings?.work_end_time || '18:00'}
                onChange={(e) => handleChange('work_end_time', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                Late Arrival Grace Period (Minutes)
              </label>
              <input
                type="number"
                min="0"
                max="60"
                value={settings?.grace_period_mins ?? 15}
                onChange={(e) => handleChange('grace_period_mins', parseInt(e.target.value, 10))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                Half-Day Minimum (Hours)
              </label>
              <input
                type="number"
                step="0.5"
                value={settings?.half_day_hours ?? 4.0}
                onChange={(e) => handleChange('half_day_hours', parseFloat(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
              <p className="text-[10px] text-stone-400 mt-1">Under this is considered Absent.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                Full-Day Standard (Hours)
              </label>
              <input
                type="number"
                step="0.5"
                value={settings?.full_day_hours ?? 8.0}
                onChange={(e) => handleChange('full_day_hours', parseFloat(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
              <p className="text-[10px] text-stone-400 mt-1">Qualifies for standard full day.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                Standard Working Days / Month
              </label>
              <input
                type="number"
                min="20"
                max="31"
                value={settings?.default_monthly_working_days ?? 26}
                onChange={(e) => handleChange('default_monthly_working_days', parseInt(e.target.value, 10))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
              <p className="text-[10px] text-stone-400 mt-1">Used for monthly wage divisor.</p>
            </div>
          </div>

          {/* Shop Leave / Weekly Off Days */}
          <div className="pt-3 border-t border-stone-100 dark:border-stone-800">
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-2">
              Shop Leave Days (Weekly Holidays)
            </label>
            <div className="flex flex-wrap gap-2">
              {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day) => {
                const leaveDays = settings?.shop_leave_days || ['Sunday'];
                const isSelected = leaveDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      const updated = isSelected
                        ? leaveDays.filter(d => d !== day)
                        : [...leaveDays, day];
                      handleChange('shop_leave_days', updated);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                      isSelected
                        ? 'bg-rose-500 text-white border-rose-500 shadow-sm shadow-rose-500/20'
                        : 'bg-stone-50 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-700'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-stone-400 mt-1.5">
              Selected days (red) are treated as Shop Leave and automatically excluded from monthly working days in Payroll.
            </p>
          </div>
        </div>

        {/* Section 3: ESP32 WiFi & System IP Configuration */}
        <div className="glass-card rounded-3xl p-6 bg-white/80 dark:bg-stone-900/80 backdrop-blur-xl border border-amber-200/70 dark:border-amber-900/50 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-800 dark:text-white">
              <Wifi className="w-4 h-4 text-amber-600" />
              <span>ESP32 WiFi & System IP Configuration</span>
            </div>
            {hwConfig.pending_sync && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                <RefreshCw className="w-3 h-3 animate-spin" />
                Waiting for ESP32 next ping to auto-update
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                WiFi Name (SSID)
              </label>
              <input
                type="text"
                placeholder="e.g. Office_WiFi_2.4G"
                value={hwConfig.wifi_ssid || ''}
                onChange={(e) => setHwConfig(prev => ({ ...prev, wifi_ssid: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                WiFi Password
              </label>
              <div className="relative">
                <input
                  type={showWifiPass ? 'text' : 'password'}
                  placeholder="Enter WiFi password"
                  value={hwConfig.wifi_password || ''}
                  onChange={(e) => setHwConfig(prev => ({ ...prev, wifi_password: e.target.value }))}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowWifiPass(prev => !prev)}
                  className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
                >
                  {showWifiPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300">
                System IP / Backend Server URL
              </label>
              {hwConfig.detected_local_ip && (
                <button
                  type="button"
                  onClick={() => setHwConfig(prev => ({ ...prev, server_url: `http://${hwConfig.detected_local_ip}:5000` }))}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                >
                  <Server className="w-3 h-3" />
                  Use Detected PC IP ({hwConfig.detected_local_ip})
                </button>
              )}
            </div>
            <input
              type="text"
              placeholder="http://192.168.1.100:5000"
              value={hwConfig.server_url || ''}
              onChange={(e) => setHwConfig(prev => ({ ...prev, server_url: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
            <p className="text-[11px] text-stone-400 mt-1">
              If ESP32 is already online, clicking Save pushes these settings automatically via OTA. For first-time flash, click Download Ready .ino.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSaveHwConfig}
              disabled={savingHw}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-stone-950 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 shadow-md shadow-amber-500/20 transition-all active:scale-95 disabled:opacity-50"
            >
              <Wifi className="w-4 h-4" />
              <span>{savingHw ? 'Saving...' : 'Save WiFi & IP to ESP32'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadFirmware}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 transition-all active:scale-95"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Download Ready .ino Firmware</span>
            </button>
          </div>
        </div>

        {/* Section 4: Hardware & Security Key */}
        <div className="glass-card rounded-3xl p-6 bg-white/80 dark:bg-stone-900/80 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-stone-800 dark:text-white pb-3 border-b border-stone-100 dark:border-stone-800">
            <Key className="w-4 h-4 text-amber-500" />
            <span>Hardware Security & ESP32 Device Key</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
              Device Authentication API Key (Secret)
            </label>
            <input
              type="text"
              value={settings?.device_api_key || ''}
              onChange={(e) => handleChange('device_api_key', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-white text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
            <p className="text-[11px] text-stone-400 mt-1">
              Must match <code className="text-amber-500 font-mono">DEVICE_API_KEY</code> defined inside ESP32 Arduino firmware.
            </p>
          </div>

          {/* Device Diagnostic Box */}
          <div className="p-4 rounded-2xl bg-stone-100/60 dark:bg-stone-800/40 border border-stone-200/60 dark:border-stone-700/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-3">
              <span className={`w-3 h-3 rounded-full ${deviceStatus.isOnline ? 'bg-emerald-500 ring-4 ring-emerald-500/20' : 'bg-amber-500 ring-4 ring-amber-500/20'}`} />
              <div>
                <p className="font-bold text-stone-800 dark:text-white">
                  ESP32 Status: {deviceStatus.isOnline ? 'Active Connection' : 'Device Offline / Standby'}
                </p>
                <p className="text-stone-400 text-[11px]">
                  Firmware: {deviceStatus.firmwareVersion || '1.0.0'} • RSSI: {deviceStatus.rssi ? `${deviceStatus.rssi} dBm` : 'N/A'} • IP: {deviceStatus.ipAddress || '192.168.1.100'}
                </p>
              </div>
            </div>

            <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
              {isConnected ? 'Socket.IO Synced' : 'Connecting...'}
            </span>
          </div>
        </div>
      </form>
    </div>
  );
}
