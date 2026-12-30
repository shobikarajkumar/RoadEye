import React, { useEffect, useState } from 'react';
import { ShieldCheck, Users, Cpu, Database, Activity, Save } from 'lucide-react';
import { adminService } from '../services/dataService';
import { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/common/StatCard';

export default function AdminPage() {
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [deviceEdits, setDeviceEdits] = useState({});

  const load = async () => {
    setError('');
    try {
      const res = await adminService.overview();
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="re-card p-10 text-center max-w-lg mx-auto space-y-3">
        <ShieldCheck className="h-12 w-12 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold text-navy-900">Administrator Access Only</h2>
        <p className="text-sm text-slate-600">
          Sign in with an administrator account to manage user roles and ESP32 sensor thresholds.
        </p>
      </div>
    );
  }

  const handleRoleChange = async (userId, role) => {
    setFeedback('');
    try {
      await adminService.updateRole(userId, role);
      setFeedback('User role updated.');
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDeviceSave = async (device) => {
    setFeedback('');
    const edit = deviceEdits[device.id] || {};
    try {
      await adminService.updateDevice(device.id, {
        threshold_g: edit.threshold_g ?? device.threshold_g,
        sampling_hz: edit.sampling_hz ?? device.sampling_hz,
      });
      setFeedback(`Updated configuration for ${device.device_uid}.`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard title="Registered Users" value={data.stats.total_users} subtitle="Admins & reviewers" icon={Users} accent="blue" />
            <StatCard title="Hardware Nodes" value={data.stats.total_devices} subtitle="ESP32 units registered" icon={Cpu} accent="navy" />
            <StatCard title="Stored Events" value={data.stats.total_events} subtitle="Total event records" icon={Database} accent="emerald" />
            <StatCard title="Telemetry Samples" value={data.stats.total_telemetry_logs} subtitle="Logged IMU points" icon={Activity} accent="amber" />
          </div>

          {/* Device calibration table */}
          <div className="re-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-navy-900">ESP32 Device Thresholds</h3>
              <p className="text-xs text-slate-500">Configure provisional alert sensitivity and sampling rate</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Device UID</th>
                    <th className="px-4 py-3">Hardware</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Alert Threshold (g)</th>
                    <th className="px-4 py-3">Sampling (Hz)</th>
                    <th className="px-5 py-3 text-right">Save</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.devices.map((d) => {
                    const edit = deviceEdits[d.id] || {};
                    return (
                      <tr key={d.id}>
                        <td className="px-5 py-3 font-mono font-bold text-brand-700">{d.device_uid}</td>
                        <td className="px-4 py-3 text-slate-700">{d.controller_type} · {d.imu_sensor}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${d.health?.is_actively_streaming ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                            {d.health?.is_actively_streaming ? 'ONLINE' : 'STANDBY'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            step="0.05"
                            className="re-input py-1 px-2 w-24 font-mono text-xs"
                            value={edit.threshold_g ?? d.threshold_g}
                            onChange={(e) =>
                              setDeviceEdits((p) => ({
                                ...p,
                                [d.id]: { ...p[d.id], threshold_g: e.target.value },
                              }))
                            }
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            className="re-input py-1 px-2 w-24 font-mono text-xs"
                            value={edit.sampling_hz ?? d.sampling_hz}
                            onChange={(e) =>
                              setDeviceEdits((p) => ({
                                ...p,
                                [d.id]: { ...p[d.id], sampling_hz: e.target.value },
                              }))
                            }
                          />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button onClick={() => handleDeviceSave(d)} className="re-btn-primary py-1.5 px-3 text-xs">
                            <Save className="h-3.5 w-3.5" /> Save
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Users table */}
          <div className="re-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-navy-900">User Management</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-5 py-3 text-right">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-5 py-3 font-semibold text-navy-900">{u.name}</td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 text-slate-500">{u.department}</td>
                      <td className="px-5 py-3 text-right">
                        <select
                          className="re-input py-1 px-2.5 w-auto text-xs"
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        >
                          <option value="admin">Admin</option>
                          <option value="reviewer">Reviewer</option>
                          <option value="operator">Operator</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
