import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { KeyRound, LogOut, Server, UserCheck } from 'lucide-react';
import { api } from '../api/client';
import type { AdminProfile } from '../types';

interface SettingsPageProps {
  admin: AdminProfile;
  onAdminUpdated: (updated: AdminProfile) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onLogout: () => void;
}

export function SettingsPage({ admin, onAdminUpdated, onNotify, onLogout }: SettingsPageProps) {
  const [fullName, setFullName] = useState(admin.fullName);
  const [email, setEmail] = useState(admin.email);
  const [role, setRole] = useState(admin.role);
  const [department, setDepartment] = useState(admin.department);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      onNotify('error', 'Full name and email are required.');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await api.updateProfile({
        fullName: fullName.trim(),
        email: email.trim(),
        role: role.trim(),
        department: department.trim(),
      });
      onAdminUpdated(updated);
      onNotify('success', 'Administrator profile updated in admin.txt.');
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      onNotify('error', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      onNotify('error', 'New password and confirmation do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('success', 'Password updated and re-hashed via C++ SHA-256.');
    } catch (err: any) {
      onNotify('error', err?.message || 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6"
    >
      {/* Profile Settings */}
      <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <UserCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Administrator Profile
            </h2>
            <p className="text-xs text-slate-500">Manage account details stored in admin.txt</p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
            <input
              type="text"
              disabled
              value={admin.username}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60 transition-colors"
          >
            {savingProfile ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      </section>

      {/* Change Password */}
      <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">Change Password</h2>
            <p className="text-xs text-slate-500">Salted SHA-256 credential update</p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Current Password *
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              New Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm New Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="rounded-lg bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60 transition-colors"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>

      {/* System Information & Logout */}
      <section className="lg:col-span-12 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700">
              <Server className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                System Information & C++ OOP Architecture
              </h2>
              <p className="text-xs text-slate-500">
                Compiled C++17 Object-Oriented Engine with permanent file persistence
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors self-start md:self-auto"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out of Session</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 text-xs">
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200/70">
            <div className="font-semibold text-slate-900 mb-1">Encapsulation</div>
            <p className="text-slate-600 leading-relaxed">
              Private/protected attributes across Vehicle, Driver, Trip, Maintenance, and Admin with validated getters/setters.
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200/70">
            <div className="font-semibold text-slate-900 mb-1">Inheritance & Polymorphism</div>
            <p className="text-slate-600 leading-relaxed">
              Car, Bus, and Truck inherit from abstract Vehicle and override calculateOperationalRatePerKm() and getOperationalProfile().
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200/70">
            <div className="font-semibold text-slate-900 mb-1">Composition & Aggregation</div>
            <p className="text-slate-600 leading-relaxed">
              TransportManagementSystem owns polymorphic vehicles via unique_ptr while Trip and Driver aggregate non-owning pointers.
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200/70">
            <div className="font-semibold text-slate-900 mb-1">Persistent Storage</div>
            <p className="font-mono text-[11px] text-slate-700 leading-relaxed">
              data/vehicles.txt · drivers.txt · trips.txt · maintenance.txt · admin.txt
            </p>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
