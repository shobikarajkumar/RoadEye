import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Download,
  Plus,
  Image as ImageIcon,
  Eye,
  RefreshCw,
  FileJson,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { eventService } from '../services/dataService';
import { extractErrorMessage } from '../services/api';
import {
  DemoDisclaimerBanner,
  SeverityBadge,
  StatusBadge,
  OriginBadge,
} from '../components/common/Badges';
import EventDetailModal from '../components/reports/EventDetailModal';

export default function ReportsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', severity: '', status: '', origin: '' });
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [formError, setFormError] = useState('');
  const [newReport, setNewReport] = useState({
    title: '',
    location_name: '',
    road_segment: '',
    latitude: '11.0764',
    longitude: '77.1422',
    accel_z: '2.25',
    speed_kmh: '25',
    notes: '',
    coordinate_source: 'fixed_test',
  });

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const res = await eventService.list(params);
      setEvents(res.events || []);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(loadEvents, 180);
    return () => clearTimeout(t);
  }, [loadEvents]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await eventService.create({
        ...newReport,
        latitude: parseFloat(newReport.latitude),
        longitude: parseFloat(newReport.longitude),
        accel_z: parseFloat(newReport.accel_z),
        speed_kmh: parseFloat(newReport.speed_kmh),
        data_origin: 'manual',
      });
      setShowCreate(false);
      setNewReport({
        title: '',
        location_name: '',
        road_segment: '',
        latitude: '11.0764',
        longitude: '77.1422',
        accel_z: '2.25',
        speed_kmh: '25',
        notes: '',
        coordinate_source: 'fixed_test',
      });
      loadEvents();
    } catch (err) {
      setFormError(extractErrorMessage(err));
    }
  };

  const activeParams = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));

  return (
    <div className="space-y-5">
      <DemoDisclaimerBanner compact />

      {/* Toolbar */}
      <div className="re-card p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              className="re-input pl-9 py-2"
              placeholder="Search code, title, location, road..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            />
          </div>
          <select
            className="re-input py-2 w-auto"
            value={filters.severity}
            onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value }))}
          >
            <option value="">All Severities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select
            className="re-input py-2 w-auto"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="false_positive">False Positive</option>
          </select>
          <select
            className="re-input py-2 w-auto"
            value={filters.origin}
            onChange={(e) => setFilters((f) => ({ ...f, origin: e.target.value }))}
          >
            <option value="">All Sources</option>
            <option value="hardware">Hardware</option>
            <option value="simulated">Simulated</option>
            <option value="manual">Manual</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button onClick={() => setShowCreate(true)} className="re-btn-primary py-2 px-3.5 text-xs">
            <Plus className="h-4 w-4" /> Log Event
          </button>
          <a
            href={eventService.getExportUrl('csv', activeParams)}
            className="re-btn-secondary py-2 px-3 text-xs"
            download
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" /> CSV
          </a>
          <a
            href={eventService.getExportUrl('json', activeParams)}
            target="_blank"
            rel="noreferrer"
            className="re-btn-secondary py-2 px-3 text-xs"
          >
            <FileJson className="h-4 w-4 text-brand-600" /> JSON
          </a>
          <button onClick={loadEvents} className="re-btn-secondary py-2 px-2.5 text-xs" title="Refresh">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="re-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-600">
            Showing <span className="font-bold text-navy-900">{events.length}</span> road-condition event reports
          </p>
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <Download className="h-3.5 w-3.5" /> Exports preserve provenance flags
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Event ID / Title</th>
                <th className="px-4 py-3">Location &amp; Coords</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Peak (g)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Photo</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">
                    {loading ? 'Loading reports...' : 'No events match your search or filter criteria.'}
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-brand-700">{ev.event_code}</p>
                      <p className="text-xs font-medium text-navy-900 max-w-[230px] truncate">{ev.title}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {new Date(ev.detected_at).toLocaleString()}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs text-navy-800">{ev.location_name}</p>
                      <p className="font-mono text-[10px] text-slate-500">
                        {Number(ev.latitude).toFixed(5)}, {Number(ev.longitude).toFixed(5)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <OriginBadge origin={ev.data_origin} />
                    </td>
                    <td className="px-4 py-3.5">
                      <SeverityBadge severity={ev.severity} provisional />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-navy-900">
                      {ev.peak_accel_g} g
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={ev.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      {ev.has_image ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <ImageIcon className="h-3.5 w-3.5" /> Attached
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">None</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => setSelectedEvent(ev)}
                        className="re-btn-secondary py-1.5 px-3 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Manual Event Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/65 backdrop-blur-sm">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="flex items-center justify-between bg-navy-900 px-5 py-4 text-white">
              <h3 className="text-base font-bold">Log Manual Field / Track Observation</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-300 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              {formError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Observation Title</label>
                <input
                  required
                  className="re-input"
                  placeholder="e.g., Controlled test strip bump #3"
                  value={newReport.title}
                  onChange={(e) => setNewReport({ ...newReport, title: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Location Name</label>
                  <input
                    required
                    className="re-input"
                    placeholder="KPRIET Test Track"
                    value={newReport.location_name}
                    onChange={(e) => setNewReport({ ...newReport, location_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Road Segment</label>
                  <input
                    className="re-input"
                    placeholder="Campus Loop"
                    value={newReport.road_segment}
                    onChange={(e) => setNewReport({ ...newReport, road_segment: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                  <input
                    required
                    type="number"
                    step="any"
                    className="re-input font-mono"
                    value={newReport.latitude}
                    onChange={(e) => setNewReport({ ...newReport, latitude: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
                  <input
                    required
                    type="number"
                    step="any"
                    className="re-input font-mono"
                    value={newReport.longitude}
                    onChange={(e) => setNewReport({ ...newReport, longitude: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Accel Z (g)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    className="re-input font-mono"
                    value={newReport.accel_z}
                    onChange={(e) => setNewReport({ ...newReport, accel_z: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Speed (km/h)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="re-input font-mono"
                    value={newReport.speed_kmh}
                    onChange={(e) => setNewReport({ ...newReport, speed_kmh: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Coord Source</label>
                  <select
                    className="re-input"
                    value={newReport.coordinate_source}
                    onChange={(e) => setNewReport({ ...newReport, coordinate_source: e.target.value })}
                  >
                    <option value="fixed_test">Fixed Test</option>
                    <option value="live_gps">Live GPS</option>
                    <option value="simulated">Simulated</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  className="re-input"
                  placeholder="Optional observation context..."
                  value={newReport.notes}
                  onChange={(e) => setNewReport({ ...newReport, notes: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="re-btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="re-btn-primary">
                  Save Observation
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onUpdated={() => {
            setSelectedEvent(null);
            loadEvents();
          }}
          onDeleted={() => {
            setSelectedEvent(null);
            loadEvents();
          }}
        />
      )}
    </div>
  );
}
