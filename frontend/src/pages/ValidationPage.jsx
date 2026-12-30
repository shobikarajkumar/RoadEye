import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Info, Plus, Save } from 'lucide-react';
import { validationService } from '../services/dataService';
import { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ValidationPage() {
  const { isAuthenticated } = useAuth();
  const [records, setRecords] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [editing, setEditing] = useState({});
  const [feedback, setFeedback] = useState('');

  const load = async () => {
    const res = await validationService.list();
    setRecords(res.records || []);
    setMetrics(res.metrics || null);
  };

  useEffect(() => {
    load();
  }, []);

  const handleFieldChange = (id, field, value) => {
    setEditing((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || records.find((r) => r.id === id)), [field]: value },
    }));
  };

  const handleSave = async (id) => {
    setFeedback('');
    try {
      const payload = editing[id];
      await validationService.update(id, payload);
      setEditing((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setFeedback('Validation record updated.');
      load();
    } catch (err) {
      setFeedback(extractErrorMessage(err));
    }
  };

  const handleAddRow = async () => {
    try {
      await validationService.create({
        surface_event: 'To be entered',
        ground_truth_label: 'pending',
        system_predicted: 'pending',
        sensor_response: 'To be measured',
        gps_test_location: 'To be recorded',
        review_status: 'Pending',
      });
      load();
    } catch (err) {
      setFeedback(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-sm text-navy-900">
        <Info className="h-5 w-5 text-brand-600 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs leading-relaxed">
          <p className="font-bold text-navy-900">Report Appendix I — Honest Validation Framework</p>
          <p className="text-slate-700">
            Per Section 2.4 and 4.3 of the RoadEye report, motion sensors respond to speed bumps, braking, turning, and
            loose mounting. No numerical accuracy claim is made until controlled, manually labelled tests are entered
            below.
          </p>
        </div>
      </div>

      {/* Metrics summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="re-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Labelled Test Rows</p>
          <p className="mt-2 text-3xl font-bold text-navy-900">{metrics?.labelled_count ?? 0}</p>
          <p className="mt-1 text-xs text-slate-500">Out of {records.length} template rows</p>
        </div>
        <div className="re-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Precision</p>
          <p className="mt-2 text-3xl font-bold text-navy-900">
            {metrics?.precision !== null && metrics?.precision !== undefined ? `${metrics.precision}%` : 'N/A'}
          </p>
          <p className="mt-1 text-xs text-slate-500">TP / (TP + FP) — real alerts</p>
        </div>
        <div className="re-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Recall</p>
          <p className="mt-2 text-3xl font-bold text-navy-900">
            {metrics?.recall !== null && metrics?.recall !== undefined ? `${metrics.recall}%` : 'N/A'}
          </p>
          <p className="mt-1 text-xs text-slate-500">TP / (TP + FN) — known defects</p>
        </div>
        <div className="re-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Confusion Matrix</p>
          <p className="mt-2 font-mono text-sm font-bold text-navy-900">
            TP:{metrics?.tp ?? 0} · FP:{metrics?.fp ?? 0} · FN:{metrics?.fn ?? 0} · TN:{metrics?.tn ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Auto-calculated from labelled rows</p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      {/* Appendix I table */}
      <div className="re-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-brand-600" />
              Validation Record Sheet (Table A.1)
            </h3>
            <p className="text-xs text-slate-500">{metrics?.note}</p>
          </div>
          {isAuthenticated && (
            <button onClick={handleAddRow} className="re-btn-primary py-2 px-3 text-xs">
              <Plus className="h-4 w-4" /> Add Test Row
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Test No.</th>
                <th className="px-4 py-3">Surface / Event</th>
                <th className="px-4 py-3">Ground Truth</th>
                <th className="px-4 py-3">System Output</th>
                <th className="px-4 py-3">Sensor Response</th>
                <th className="px-4 py-3">GPS / Test Location</th>
                <th className="px-4 py-3">Review</th>
                {isAuthenticated && <th className="px-4 py-3 text-right">Save</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((r) => {
                const draft = editing[r.id] || r;
                const isDirty = Boolean(editing[r.id]);
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-brand-700">{r.test_no}</td>
                    <td className="px-4 py-3">
                      {isAuthenticated ? (
                        <input
                          className="re-input py-1.5 px-2.5 text-xs min-w-[160px]"
                          value={draft.surface_event}
                          onChange={(e) => handleFieldChange(r.id, 'surface_event', e.target.value)}
                        />
                      ) : (
                        r.surface_event
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isAuthenticated ? (
                        <select
                          className="re-input py-1.5 px-2 text-xs"
                          value={draft.ground_truth_label}
                          onChange={(e) => handleFieldChange(r.id, 'ground_truth_label', e.target.value)}
                        >
                          <option value="pending">Pending</option>
                          <option value="pothole">Real Pothole</option>
                          <option value="non_pothole">Non-Pothole</option>
                        </select>
                      ) : (
                        r.ground_truth_label
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isAuthenticated ? (
                        <select
                          className="re-input py-1.5 px-2 text-xs"
                          value={draft.system_predicted}
                          onChange={(e) => handleFieldChange(r.id, 'system_predicted', e.target.value)}
                        >
                          <option value="pending">Pending</option>
                          <option value="alert">Alert Triggered</option>
                          <option value="no_alert">No Alert</option>
                        </select>
                      ) : (
                        r.system_predicted
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isAuthenticated ? (
                        <input
                          className="re-input py-1.5 px-2.5 text-xs min-w-[140px]"
                          value={draft.sensor_response}
                          onChange={(e) => handleFieldChange(r.id, 'sensor_response', e.target.value)}
                        />
                      ) : (
                        r.sensor_response
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isAuthenticated ? (
                        <input
                          className="re-input py-1.5 px-2.5 text-xs min-w-[140px]"
                          value={draft.gps_test_location}
                          onChange={(e) => handleFieldChange(r.id, 'gps_test_location', e.target.value)}
                        />
                      ) : (
                        r.gps_test_location
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isAuthenticated ? (
                        <select
                          className="re-input py-1.5 px-2 text-xs"
                          value={draft.review_status}
                          onChange={(e) => handleFieldChange(r.id, 'review_status', e.target.value)}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Reviewed">Reviewed</option>
                        </select>
                      ) : (
                        r.review_status
                      )}
                    </td>
                    {isAuthenticated && (
                      <td className="px-4 py-3 text-right">
                        <button
                          disabled={!isDirty}
                          onClick={() => handleSave(r.id)}
                          className="re-btn-primary py-1.5 px-2.5 text-xs disabled:opacity-30"
                        >
                          <Save className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
