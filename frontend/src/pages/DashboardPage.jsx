import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  XOctagon,
  Activity,
  ArrowRight,
  MapPin,
  Gauge,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { analyticsService } from '../services/dataService';
import { extractErrorMessage } from '../services/api';
import { StatCard } from '../components/common/StatCard';
import {
  DemoDisclaimerBanner,
  SeverityBadge,
  StatusBadge,
  OriginBadge,
} from '../components/common/Badges';
import RoadMapView from '../components/map/RoadMapView';
import EventDetailModal from '../components/reports/EventDetailModal';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.getSummary();
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load dashboard analytics. Is the Flask backend running?'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-navy-900/10" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
        <div className="h-80 rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="re-card p-8 text-center space-y-4">
        <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-navy-900">Backend Connection Issue</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">{error}</p>
        <button onClick={load} className="re-btn-primary">
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      </div>
    );
  }

  const { kpis, severity_distribution, status_distribution, daily_trend, top_segments, recent_events } = data;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-brand-700 p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="absolute right-20 bottom-0 h-40 w-40 rounded-full bg-sky-300/10 blur-2xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-brand-200">
              <Activity className="h-3.5 w-3.5" />
              ESP32 • MPU6050 IMU • NEO-6M GPS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Intelligent Road-Condition Intelligence
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              Four-stage detection pipeline: <strong className="text-white">Sense → Analyse → Locate → Review</strong>.
              Candidate impact events are geo-tagged and triaged with human verification before maintenance action.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/live" className="re-btn-primary bg-white text-navy-900 hover:bg-brand-50">
              <Activity className="h-4 w-4 text-brand-600" />
              Open Live Monitor
            </Link>
            <Link
              to="/map"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-sm font-semibold text-white transition"
            >
              <MapPin className="h-4 w-4" />
              Explore Map
            </Link>
          </div>
        </div>
      </section>

      <DemoDisclaimerBanner compact />

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Road Events"
          value={kpis.total_events}
          subtitle={`${kpis.hardware_events} hardware · ${kpis.simulated_events} simulated`}
          icon={AlertCircle}
          accent="blue"
          trend={`Avg ${kpis.avg_peak_accel_g}g`}
        />
        <StatCard
          title="Verified Potholes"
          value={kpis.verified_potholes}
          subtitle="Confirmed via human review"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Pending Reports"
          value={kpis.pending_reports}
          subtitle="Awaiting reviewer inspection"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="False Positives"
          value={kpis.false_positives}
          subtitle="Speed bumps, braking & bumps"
          icon={XOctagon}
          accent="slate"
        />
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* 7-day trend */}
        <div className="re-card p-5 xl:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-navy-900">7-Day Detection Activity</h3>
              <p className="text-xs text-slate-500">Total recorded candidate events vs verified potholes</p>
            </div>
            <button onClick={load} className="re-btn-secondary py-1.5 px-3 text-xs">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily_trend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="verifiedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 8px 24px rgba(11,22,44,0.12)',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Events"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fill="url(#totalGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="verified"
                  name="Verified"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#verifiedGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity pie */}
        <div className="re-card p-5 flex flex-col">
          <h3 className="text-sm font-bold text-navy-900">Provisional Severity Split</h3>
          <p className="text-xs text-slate-500 mb-3">Based on calibrated IMU acceleration bands</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severity_distribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {severity_distribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-2">
            {severity_distribution.map((s) => (
              <div key={s.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </span>
                <span className="font-bold text-navy-900">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Map preview + Corridors Bar Chart */}
      <section className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-3 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-navy-900">Recent Events Map Preview</h3>
              <p className="text-xs text-slate-500">Arasur · KPRIET · Coimbatore NH-544 Corridor</p>
            </div>
            <Link to="/map" className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1">
              Full Map <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <RoadMapView events={recent_events} height="340px" onSelectEvent={setSelectedEvent} />
        </div>

        <div className="re-card p-5 xl:col-span-2 flex flex-col">
          <h3 className="text-sm font-bold text-navy-900">Events by Road Segment</h3>
          <p className="text-xs text-slate-500 mb-4">Top corridors by recorded candidate events</p>
          <div className="flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top_segments}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  dataKey="segment"
                  type="category"
                  width={120}
                  tick={{ fontSize: 10, fill: '#334155' }}
                />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="high" stackId="a" name="High" fill="#ef4444" radius={[0, 0, 0, 0]} />
                <Bar dataKey="medium" stackId="a" name="Medium" fill="#f59e0b" />
                <Bar dataKey="low" stackId="a" name="Low" fill="#2563eb" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
            {status_distribution.map((st) => (
              <div key={st.name} className="rounded-lg bg-slate-50 py-2">
                <p className="text-base font-bold text-navy-900">{st.value}</p>
                <p className="text-[10px] text-slate-500">{st.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Activity Table */}
      <section className="re-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-navy-900">Recent Detection Activity</h3>
            <p className="text-xs text-slate-500">Click any event to inspect sensor telemetry or verify</p>
          </div>
          <Link to="/reports" className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1">
            View All Reports <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Event</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Origin</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Peak Accel</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Detected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent_events.map((ev) => (
                <tr
                  key={ev.id}
                  onClick={() => setSelectedEvent(ev)}
                  className="hover:bg-brand-50/40 cursor-pointer transition"
                >
                  <td className="px-5 py-3.5">
                    <p className="font-mono text-xs font-semibold text-brand-700">{ev.event_code}</p>
                    <p className="text-xs font-medium text-navy-900 truncate max-w-[220px]">{ev.title}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">{ev.location_name}</td>
                  <td className="px-4 py-3.5">
                    <OriginBadge origin={ev.data_origin} />
                  </td>
                  <td className="px-4 py-3.5">
                    <SeverityBadge severity={ev.severity} provisional />
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold text-navy-800">
                    <span className="inline-flex items-center gap-1">
                      <Gauge className="h-3.5 w-3.5 text-brand-500" />
                      {ev.peak_accel_g} g
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={ev.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right text-xs text-slate-500 whitespace-nowrap">
                    {new Date(ev.detected_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onUpdated={() => {
            setSelectedEvent(null);
            load();
          }}
          onDeleted={() => {
            setSelectedEvent(null);
            load();
          }}
        />
      )}
    </div>
  );
}
