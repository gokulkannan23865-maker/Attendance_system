import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, ArrowRight, ShieldCheck, Sparkles, MapPin, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setLoading(true);
    const res = await login(email, password);
    setLoading(false);

    if (res.success) {
      navigate('/');
    }
  };

  const handleFillDemo = () => {
    setEmail('admin@system.com');
    setPassword('admin123');
    toast.success('Demo credentials loaded!');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 relative overflow-hidden bg-stone-950 text-white">
      {/* Real Juicy Hut Shop Front Photo with Smooth Ken Burns Motion */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-35 animate-ken-burns pointer-events-none"
        style={{ backgroundImage: "url('/assets/juicy-hut-shopfront.jpg')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-stone-950/90 via-stone-950/75 to-amber-950/75 pointer-events-none" />

      {/* Warm Ambient Orbs */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-rose-500/15 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-4xl relative z-10 grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-amber-400/25 shadow-2xl shadow-black/70 bg-stone-900/70 backdrop-blur-2xl"
      >
        {/* Left Visual Showcase Column (Shop Front + Signature Shake) */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-7 bg-stone-950/60 border-r border-white/10 overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-45 hover:scale-105 transition-transform duration-700"
            style={{ backgroundImage: "url('/assets/juicy-hut-shopfront.jpg')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/65 to-stone-950/40" />

          {/* Top Logo Pill */}
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="relative z-10 flex items-center gap-3"
          >
            <div className="w-12 h-12 rounded-full bg-white p-0.5 shadow-lg ring-2 ring-amber-400/70 overflow-hidden">
              <img
                src="/assets/juicy-hut-logo.png"
                alt="Juicy Hut"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <h2 className="font-black text-lg tracking-tight text-amber-300">JUICY HUT</h2>
              <p className="text-[11px] font-semibold text-stone-300 uppercase tracking-wider">
                Fight with taste
              </p>
            </div>
          </motion.div>

          {/* Bottom Signature Shake Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5 }}
            className="relative z-10 space-y-3"
          >
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-stone-900/80 backdrop-blur-md border border-amber-400/25 shadow-lg">
              <img
                src="/assets/juicy-hut-shake.jpg"
                alt="Juicy Hut Signature Shake"
                className="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-amber-400/30"
              />
              <div>
                <p className="text-xs font-bold text-amber-300">Freshly Made For You!</p>
                <p className="text-[11px] text-stone-300 leading-snug mt-0.5">
                  Biometric Staff Attendance & Automated Payroll Portal
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-stone-400 px-1">
              <span className="flex items-center gap-1"><Phone className="w-3 h-3 text-amber-400" /> 99947 57888</span>
              <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-rose-400" /> Juicy Hut Store</span>
            </div>
          </motion.div>
        </div>

        {/* Right Login Form Column */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          {/* Mobile Header */}
          <div className="flex lg:hidden items-center gap-3 mb-6">
            <div className="w-14 h-14 rounded-full bg-white p-0.5 shadow-lg ring-2 ring-amber-400/60 overflow-hidden">
              <img
                src="/assets/juicy-hut-logo.png"
                alt="Juicy Hut"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <h1 className="text-2xl font-black text-amber-300 tracking-tight">JUICY HUT</h1>
              <p className="text-xs text-stone-300">Fight with taste • Attendance & Payroll</p>
            </div>
          </div>

          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">Shop Admin Login</h2>
              <p className="text-xs text-stone-400 mt-0.5">
                Sign in to manage staff shifts, ESP32 biometrics & payroll
              </p>
            </div>
            <span className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/25">
              <ShieldCheck className="w-5 h-5" />
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Admin Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@system.com"
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-stone-950/70 border border-stone-700/80 text-white placeholder-stone-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-stone-950/70 border border-stone-700/80 text-white placeholder-stone-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 px-4 rounded-xl font-bold text-sm text-stone-950 bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 shadow-xl shadow-amber-500/25 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In to Juicy Hut Dashboard'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </motion.button>
          </form>

          {/* Quick Demo Credentials Button */}
          <div className="mt-6 pt-5 border-t border-stone-800/80 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleFillDemo}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Use Demo Admin Credentials</span>
            </button>
            <p className="text-[11px] text-stone-400">
              Default: <code className="text-amber-300">admin@system.com</code> / <code className="text-amber-300">admin123</code>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
