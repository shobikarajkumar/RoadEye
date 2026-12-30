import React from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Cpu,
  FlaskConical,
  MapPin,
  Edit3,
} from 'lucide-react';

export function SeverityBadge({ severity, provisional = false }) {
  const styles = {
    High: 'bg-red-50 text-red-700 border-red-200',
    Medium: 'bg-amber-50 text-amber-700 border-amber-200',
    Low: 'bg-blue-50 text-blue-700 border-blue-200',
  };
  const dot = {
    High: 'bg-red-500',
    Medium: 'bg-amber-500',
    Low: 'bg-blue-500',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[severity] || styles.Low
      }`}
      title="Provisional severity based on calibrated IMU threshold"
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot[severity] || dot.Low}`} />
      {severity}
      {provisional && <span className="opacity-70 font-normal">• Prov.</span>}
    </span>
  );
}

export function StatusBadge({ status }) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Verified
      </span>
    );
  }
  if (status === 'false_positive') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
        <XCircle className="h-3.5 w-3.5" />
        False Positive
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
      <Clock className="h-3.5 w-3.5" />
      Pending
    </span>
  );
}

export function OriginBadge({ origin }) {
  if (origin === 'hardware') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-300/60">
        <Cpu className="h-3 w-3" />
        HARDWARE
      </span>
    );
  }
  if (origin === 'manual') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 border border-indigo-200">
        <Edit3 className="h-3 w-3" />
        MANUAL
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200">
      <FlaskConical className="h-3 w-3" />
      SIMULATED
    </span>
  );
}

export function CoordSourceBadge({ source }) {
  const map = {
    live_gps: { label: 'Live GPS', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    fixed_test: { label: 'Fixed Test Coord', cls: 'text-violet-700 bg-violet-50 border-violet-200' },
    simulated: { label: 'Demo Coord', cls: 'text-slate-600 bg-slate-100 border-slate-200' },
  };
  const cfg = map[source] || map.simulated;
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${cfg.cls}`}>
      <MapPin className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

export function DemoDisclaimerBanner({ compact = false }) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 text-amber-900 ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm'
      }`}
    >
      <AlertTriangle className={`${compact ? 'h-4 w-4' : 'h-4 w-4 mt-0.5'} shrink-0 text-amber-600`} />
      <p className="leading-relaxed">
        <span className="font-semibold">Demonstration Transparency:</span> Records labelled{' '}
        <span className="font-mono text-[11px] font-semibold bg-amber-100 px-1.5 py-0.5 rounded">SIMULATED</span>{' '}
        are synthetic demo samples for project evaluation — not live ESP32/NEO-6M field measurements. Provisional
        severity scores require human inspection.
      </p>
    </div>
  );
}
