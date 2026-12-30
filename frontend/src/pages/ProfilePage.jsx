import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Save, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/dataService';
import { extractErrorMessage } from '../services/api';

export default function ProfilePage() {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    phone: user?.phone || '',
    current_password: '',
    new_password: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  if (!isAuthenticated) {
    return (
      <div className="re-card p-10 text-center max-w-lg mx-auto space-y-4">
        <User className="h-12 w-12 text-brand-600 mx-auto" />
        <h2 className="text-lg font-bold text-navy-900">Sign In Required</h2>
        <p className="text-sm text-slate-600">
          Sign in to manage your inspector profile, verify candidate detections, and update validation records.
        </p>
        <Link to="/login" className="re-btn-primary">
          <LogIn className="h-4 w-4" /> Go to Sign In
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const res = await authService.updateProfile(form);
      refreshUser(res.user);
      setForm((f) => ({ ...f, current_password: '', new_password: '' }));
      setMessage({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setMessage({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="re-card p-6 flex items-center gap-4 bg-navy-900 text-white border-navy-800">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-2xl font-extrabold">
          {user?.name?.charAt(0).toUpperCase()}
        </div>
        <div>
          <h2 className="text-xl font-bold">{user?.name}</h2>
          <p className="text-xs text-slate-300">{user?.email}</p>
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-brand-500/20 border border-brand-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-300">
            <ShieldCheck className="h-3 w-3" /> {user?.role}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="re-card p-6 space-y-4">
        <h3 className="text-sm font-bold text-navy-900">Account Information</h3>
        {message && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-semibold border ${
              message.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {message.text}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              required
              className="re-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input
              className="re-input"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Department / Team</label>
          <input
            className="re-input"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
          />
        </div>

        <hr className="border-slate-100 my-2" />
        <h3 className="text-sm font-bold text-navy-900">Change Password (Optional)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              className="re-input"
              value={form.current_password}
              onChange={(e) => setForm({ ...form, current_password: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
            <input
              type="password"
              minLength={6}
              className="re-input"
              value={form.new_password}
              onChange={(e) => setForm({ ...form, new_password: e.target.value })}
            />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="re-btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
