import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, ArrowRight, Car, Eye, EyeOff, Lock, ShieldCheck, Truck, User } from 'lucide-react';
import { api, setAuthToken } from '../api/client';
import type { AdminProfile } from '../types';

const LOGIN_HERO_IMAGE = '/src/assets/images/login_fleet_hero_1796962660563.jpg';
const REMEMBER_USER_KEY = 'tms_remembered_username';

interface LoginPageProps {
  onLoginSuccess: (admin: AdminProfile) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const savedUser = typeof window !== 'undefined' ? localStorage.getItem(REMEMBER_USER_KEY) || '' : '';
  const [username, setUsername] = useState(savedUser || 'admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(savedUser));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.login(username.trim(), password, rememberMe);
      setAuthToken(data.token);
      if (rememberMe) {
        localStorage.setItem(REMEMBER_USER_KEY, username.trim());
      } else {
        localStorage.removeItem(REMEMBER_USER_KEY);
      }
      onLoginSuccess(data.admin);
    } catch (err: any) {
      setError(err?.message || 'Invalid credentials. Please verify and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setUsername('admin');
    setPassword('admin123');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#070D1F] flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Animated Full-Screen Truck & Car Fleet Background Photo */}
      <motion.img
        src={LOGIN_HERO_IMAGE}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        initial={{ scale: 1.05, opacity: 0.2 }}
        animate={{ scale: [1.05, 1.12, 1.05], x: [0, -16, 0], opacity: 0.28 }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover blur-[2px]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#070D1F]/92 via-[#1E1B4B]/82 to-[#0B132B]/92" />

      {/* Animated Ambient Glows */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.25, 0.4, 0.25] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-indigo-600/35 blur-3xl"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.35, 0.2] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
        className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-orange-500/30 blur-3xl"
      />

      {/* Animated Background Highway Lane with Gliding Truck & Car */}
      <div className="pointer-events-none absolute inset-x-0 bottom-6 h-12 overflow-hidden opacity-30">
        <div className="absolute inset-x-0 bottom-1 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent" />
        <motion.div
          animate={{ x: ['-10vw', '110vw'] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          className="absolute bottom-2 flex items-center gap-2 text-cyan-300"
        >
          <Truck className="h-7 w-7" />
        </motion.div>
        <motion.div
          animate={{ x: ['110vw', '-10vw'] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear', delay: 2 }}
          className="absolute bottom-2 flex items-center gap-2 text-orange-300"
        >
          <Car className="h-6 w-6 scale-x-[-1]" />
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-5xl rounded-2xl bg-white/95 backdrop-blur-md shadow-[0_25px_70px_-15px_rgba(0,0,0,0.65)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-white/20"
      >
        {/* Left Visual Fleet Showcase */}
        <div className="lg:col-span-6 relative bg-[#0F172A] text-white flex flex-col justify-between min-h-[280px] lg:min-h-[580px] overflow-hidden">
          <motion.img
            src={LOGIN_HERO_IMAGE}
            alt="Commercial transport fleet operations hub with truck, sedan, and bus"
            referrerPolicy="no-referrer"
            initial={{ scale: 1 }}
            animate={{ scale: [1, 1.08, 1], x: [0, -10, 0] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 h-full w-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070D1F] via-[#0B132B]/55 to-[#1E1B4B]/65" />

          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="relative z-10 m-6 p-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-3 w-fit"
          >
            <motion.div
              whileHover={{ rotate: [0, -6, 6, 0], scale: 1.05 }}
              transition={{ duration: 0.4 }}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 via-indigo-600 to-orange-500 text-white shadow-md"
            >
              <Truck className="h-5 w-5" />
            </motion.div>
            <div>
              <div className="font-display text-base font-bold tracking-tight text-white">
                Transport Management System
              </div>
              <div className="text-xs text-cyan-200">Commercial Fleet Control Platform</div>
            </div>
          </motion.div>

          <div className="relative z-10 p-8 space-y-5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-white [text-wrap:balance]">
              Unified dispatch, vehicle registry, and maintenance control.
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed max-w-md">
              Operating across Lahore, Islamabad, Peshawar, Karachi, Multan, and beyond — managing
              cars, transit buses, heavy freight trucks, drivers, and route schedules.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 pt-2 border-t border-white/15">
              <span>Fleet Registry</span>
              <span aria-hidden="true">·</span>
              <span>Driver Compliance</span>
              <span aria-hidden="true">·</span>
              <span>Trip Analytics</span>
              <span aria-hidden="true">·</span>
              <span>CSV Reporting</span>
            </div>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center bg-[radial-gradient(circle_at_top_right,_rgba(6,182,212,0.16),_transparent_48%),radial-gradient(circle_at_bottom_left,_rgba(249,115,22,0.12),_transparent_45%),linear-gradient(145deg,_#FFFFFF_0%,_#F3F6FF_55%,_#EBF1FF_100%)] relative overflow-hidden"
        >
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-cyan-500 via-indigo-600 to-orange-500" />

          <div className="mb-8">
            <h2 className="font-display text-2xl sm:text-[1.7rem] font-extrabold bg-gradient-to-r from-[#0B132B] via-indigo-700 to-cyan-600 bg-clip-text text-transparent">
              Sign in to Operations
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Enter your administrator credentials to access the fleet workspace.
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              role="alert"
            >
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-username" className="block text-sm font-semibold text-indigo-950 mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-500" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full rounded-xl border border-indigo-200/90 bg-white/95 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-indigo-950 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-cyan-600" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-indigo-200/90 bg-white/95 pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-indigo-500 hover:text-cyan-700 focus:outline-none transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-indigo-300 text-indigo-600 focus:ring-cyan-600"
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={fillDemo}
                className="text-xs font-semibold text-cyan-700 hover:text-orange-600 transition-colors cursor-pointer"
              >
                Fill Demo Credentials
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:from-cyan-700 hover:via-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:opacity-60 transition-all cursor-pointer"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-8 rounded-xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-white/95 to-cyan-50/90 px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5 text-xs text-slate-700">
              <ShieldCheck className="h-4 w-4 text-cyan-600 shrink-0" />
              <span>
                Demo access: <strong className="font-mono text-indigo-900">admin</strong> /{' '}
                <strong className="font-mono text-indigo-900">admin123</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:from-indigo-700 hover:to-cyan-700 whitespace-nowrap transition-all cursor-pointer"
            >
              Auto-fill
            </button>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
