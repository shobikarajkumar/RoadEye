import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Activity,
  Cpu,
  Satellite,
  Play,
  Square,
  Zap,
  AlertTriangle,
  MapPin,
  Gauge,
  Radio,
  CheckCircle2,
  FlaskConical,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { telemetryService } from '../services/dataService';
import { extractErrorMessage } from '../services/api';
import { SeverityBadge, OriginBadge, CoordSourceBadge } from '../components/common/Badges';

export default function LiveMonitorPage() {
  const [status, setStatus] = useState(null);
  const [demoRunning, setDemoRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bannerMsg, setBannerMsg] = useState(null);
  const [error, setError] = useState('');
  const timerRef = useRef(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await telemetryService.getStatus();
      setStatus(res);
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not fetch telemetry status.'));
    }
  }, []);

  useEffect(() => {
    loadStatus();
    const poll = setInterval(loadStatus, 5000);
    return () => clearInterval(poll);
  }, [loadStatus]);

  useEffect(() => {
    if (!demoRunning) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(async () => {
      try {
        const roll = Math.random();
        const type = roll > 0.92 ? 'high' : roll > 0.82 ? 'medium' : roll > 0.72 ? 'low' : 'normal';
        const res = await telemetryService.simulate(type, true);
        if (res.event) {
          setBannerMsg({
            type: 'event',
            text: `Simulated ${res.event.severity} candidate event logged (${res.event.event_code}) — Δz=${res.detection.delta_z_g}g`,
          });
        }
        loadStatus();
      } catch {
        setDemoRunning(false);
      }
    }, 2200);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [demoRunning, loadStatus]);

  const triggerSimulation = async (spikeType) => {
    setBusy(true);
    setBannerMsg(null);
    try {
      const res = await telemetryService.simulate(spikeType, true);
      if (res.event) {
        setBannerMsg({
          type: 'event',
          text: `[SIMULATED] Generated ${res.event.event_code}: ${res.event.severity} provisional severity (Peak ${res.event.peak_accel_g}g, Δz ${res.detection.delta_z_g}g).`,
        });
      } else {
        setBannerMsg({
          type: 'info',
          text: `[SIMULATED] Normal baseline sample recorded (az=${res.reading.accel_z}g).`,
        });
      }
      await loadStatus();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const device = status?.device;
  const health = status?.health;
  const latest = status?.latest_reading;
  const latestEvent = status?.latest_event;
  const isLive = Boolean(health?.is_actively_streaming);

  const chartData = (status?.recent_readings || []).map((r, i) => ({
    idx: i + 1,
    time: new Date(r.recorded_at).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' }),
    az: r.accel_z,
    ax: r.accel_x,
    ay: r.accel_y,
    mag: r.magnitude_g,
  }));

  return (
    <div className="space-y-6">
      {/* Mode status banner */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl p-5 border shadow-sm ${
          isLive
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : 'bg-navy-900 border-navy-800 text-white'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isLive ? 'bg-emerald-600 text-white' : 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
            }`}
          >
            <Radio className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold">
                {isLive ? 'Live ESP32 Hardware Connected' : 'Hardware Standby — Demo Mode Available'}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                  isLive
                    ? 'bg-emerald-200 text-emerald-900'
                    : 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                }`}
              >
                {isLive ? 'LIVE HARDWARE' : 'NO HARDWARE STREAM'}
              </span>
            </div>
            <p className={`text-xs mt-1 ${isLive ? 'text-emerald-800' : 'text-slate-300'}`}>
              {isLive
                ? `Receiving real telemetry packets from ${device?.device_uid}. Last packet ${health?.seconds_since_seen}s ago.`
                : 'Real ESP32 telemetry has not been detected in the last 15 seconds. All simulated readings below are explicitly tagged SIMULATED and never disguised as hardware data.'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setDemoRunning((v) => !v)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shrink-0 transition ${
            demoRunning
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-600/30'
          }`}
        >
          {demoRunning ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" /> Stop Demo Stream
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" /> Start Simulated Demo
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {bannerMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
            bannerMsg.type === 'event'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-blue-50 border-blue-200 text-blue-900'
          }`}
        >
          <FlaskConical className="h-4 w-4 shrink-0" />
          {bannerMsg.text}
        </div>
      )}

      {/* Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="re-card p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">ESP32 Sensor</span>
            <Cpu className={`h-5 w-5 ${isLive ? 'text-emerald-600' : 'text-amber-500'}`} />
          </div>
          <p className="text-xl font-bold text-navy-900">{isLive ? 'Connected' : 'Standby'}</p>
          <p className="text-xs text-slate-500">{device?.imu_sensor || 'MPU6050 I²C'} · {device?.sampling_hz || 50} Hz</p>
        </div>

        <div className="re-card p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">NEO-6M GPS</span>
            <Satellite className={`h-5 w-5 ${device?.gps_fix && isLive ? 'text-emerald-600' : 'text-slate-400'}`} />
          </div>
          <p className="text-xl font-bold text-navy-900">
            {device?.gps_fix && isLive ? '3D Fix Active' : 'No Live Fix'}
          </p>
          <p className="text-xs text-slate-500">
            {device?.satellites || 0} satellites · Indoor test coord fallback ready
          </p>
        </div>

        <div className="re-card p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Latest Vertical (az)</span>
            <Gauge className="h-5 w-5 text-brand-600" />
          </div>
          <p className="text-xl font-bold font-mono text-navy-900">
            {latest ? `${latest.accel_z.toFixed(3)} g` : '—'}
          </p>
          <div className="flex items-center gap-2">
            {latest && <OriginBadge origin={latest.data_origin} />}
            <span className="text-[11px] text-slate-500">
              |a|={latest ? latest.magnitude_g.toFixed(2) : '0.00'}g
            </span>
          </div>
        </div>

        <div className="re-card p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Current Coords</span>
            <MapPin className="h-5 w-5 text-brand-600" />
          </div>
          <p className="text-sm font-bold font-mono text-navy-900 pt-1">
            {latest?.latitude ? `${latest.latitude.toFixed(5)}, ${latest.longitude.toFixed(5)}` : '11.07640, 77.14220'}
          </p>
          <CoordSourceBadge source={latest?.gps_fix ? 'live_gps' : 'simulated'} />
        </div>
      </div>

      {/* Live Waveform Chart + Trigger Console */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="re-card p-5 xl:col-span-2 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
                <Activity className="h-4 w-4 text-brand-600" />
                Acceleration Telemetry Stream (MPU6050 Axes)
              </h3>
              <p className="text-xs text-slate-500">
                Recent {chartData.length} samples • Dashed line indicates provisional alert threshold (~1.85g)
              </p>
            </div>
            {latest && <OriginBadge origin={latest.data_origin} />}
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis domain={[-1, 3.8]} tick={{ fontSize: 11, fill: '#64748b' }} unit="g" />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <ReferenceLine y={1.85} stroke="#ef4444" strokeDasharray="5 5" label={{ value: 'Alert ~1.85g', position: 'insideTopRight', fill: '#ef4444', fontSize: 10 }} />
                <ReferenceLine y={1.0} stroke="#94a3b8" strokeDasharray="2 4" />
                <Line type="monotone" dataKey="az" name="Z-Axis (Vertical)" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 2 }} isAnimationActive={false} />
                <Line type="monotone" dataKey="ax" name="X-Axis" stroke="#64748b" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="ay" name="Y-Axis" stroke="#0ea5e9" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Demo Mode Simulator Controls */}
        <div className="re-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" />
              Simulated Test Event Injector
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Use these controls during your college evaluation to demonstrate the end-to-end detection pipeline
              before connecting physical ESP32 hardware.
            </p>
            <div className="grid grid-cols-1 gap-2.5 pt-2">
              <button
                disabled={busy}
                onClick={() => triggerSimulation('normal')}
                className="re-btn-secondary justify-between text-xs py-2.5"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Normal Smooth Road (~1.0g)
                </span>
                <span className="text-[10px] font-mono text-slate-400">NO ALERT</span>
              </button>
              <button
                disabled={busy}
                onClick={() => triggerSimulation('low')}
                className="re-btn-secondary justify-between text-xs py-2.5 border-blue-200 hover:bg-blue-50"
              >
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-blue-600" />
                  Low Severity Ripple (~1.75g)
                </span>
                <span className="text-[10px] font-bold text-blue-600">LOW</span>
              </button>
              <button
                disabled={busy}
                onClick={() => triggerSimulation('medium')}
                className="re-btn-secondary justify-between text-xs py-2.5 border-amber-200 hover:bg-amber-50"
              >
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Medium Surface Dip (~2.3g)
                </span>
                <span className="text-[10px] font-bold text-amber-600">MEDIUM</span>
              </button>
              <button
                disabled={busy}
                onClick={() => triggerSimulation('high')}
                className="re-btn-secondary justify-between text-xs py-2.5 border-red-200 hover:bg-red-50"
              >
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  High Severity Pothole (~3.0g)
                </span>
                <span className="text-[10px] font-bold text-red-600">HIGH</span>
              </button>
              <button
                disabled={busy}
                onClick={() => triggerSimulation('speed_bump')}
                className="re-btn-secondary justify-between text-xs py-2.5"
              >
                <span className="flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-violet-600" />
                  Speed Bump (False-Positive Test)
                </span>
                <span className="text-[10px] font-bold text-violet-600">GYRO</span>
              </button>
            </div>
          </div>
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            All injected samples are persisted with <code className="font-mono font-semibold">data_origin="simulated"</code>.
          </p>
        </div>
      </div>

      {/* Latest Event Summary */}
      {latestEvent && (
        <div className="re-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Latest Logged Event
              </span>
              <span className="font-mono text-xs font-bold text-brand-700">{latestEvent.event_code}</span>
              <OriginBadge origin={latestEvent.data_origin} />
              <SeverityBadge severity={latestEvent.severity} provisional />
            </div>
            <p className="text-base font-bold text-navy-900">{latestEvent.title}</p>
            <p className="text-xs text-slate-500">
              {latestEvent.location_name} · Peak {latestEvent.peak_accel_g}g · Δz {latestEvent.delta_z_g}g ·{' '}
              {new Date(latestEvent.detected_at).toLocaleString()}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[11px] font-semibold uppercase text-slate-400">Coordinates</p>
            <p className="font-mono text-xs font-semibold text-navy-900">
              {Number(latestEvent.latitude).toFixed(5)}, {Number(latestEvent.longitude).toFixed(5)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
