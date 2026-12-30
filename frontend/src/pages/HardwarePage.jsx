import React from 'react';
import { Cpu, Satellite, Radio, Terminal, AlertTriangle, Layers } from 'lucide-react';

const stages = [
  { step: '01', title: 'Road Surface / IMU', desc: 'MPU6050 captures 3-axis acceleration & gyroscope response at steady 50 Hz.', icon: Layers },
  { step: '02', title: 'ESP32 Controller', desc: 'Applies smoothing, estimates moving vertical baseline, detects peak Δz events.', icon: Cpu },
  { step: '03', title: 'NEO-6M GPS Tagging', desc: 'Attaches UTC timestamp and outdoor GPS coordinates (or fixed indoor test coord).', icon: Satellite },
  { step: '04', title: 'Dashboard & Review', desc: 'Streams to Flask REST API for mapping, photo upload & human verification.', icon: Radio },
];

const wiring = [
  { module: 'MPU6050 IMU', pin: 'VCC / GND', esp32: '3.3V / GND', iface: 'Power' },
  { module: 'MPU6050 IMU', pin: 'SDA', esp32: 'GPIO 21', iface: 'I²C Data' },
  { module: 'MPU6050 IMU', pin: 'SCL', esp32: 'GPIO 22', iface: 'I²C Clock' },
  { module: 'NEO-6M GPS', pin: 'TX', esp32: 'GPIO 16 (RX2)', iface: 'UART 9600' },
  { module: 'NEO-6M GPS', pin: 'RX', esp32: 'GPIO 17 (TX2)', iface: 'UART 9600' },
  { module: 'Status LED', pin: 'Anode', esp32: 'GPIO 2', iface: 'Digital Output' },
];

const samplePayload = `POST /api/telemetry/ingest
Content-Type: application/json
X-Device-Key: roadeye-esp32-dev-key

{
  "device_uid": "ESP32-ROADEYE-01",
  "accel_x": 0.14,
  "accel_y": -0.22,
  "accel_z": 2.86,
  "gyro_x": 21.4,
  "gyro_y": -11.8,
  "gyro_z": 6.2,
  "baseline_z": 1.0,
  "latitude": 11.07640,
  "longitude": 77.14220,
  "gps_fix": true,
  "satellites": 7,
  "speed_kmh": 28.5,
  "coordinate_source": "live_gps",
  "data_origin": "hardware"
}`;

export default function HardwarePage() {
  return (
    <div className="space-y-6">
      {/* Four-stage pipeline */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stages.map((s) => (
          <div key={s.step} className="re-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-md">
                STAGE {s.step}
              </span>
              <s.icon className="h-5 w-5 text-navy-700" />
            </div>
            <h3 className="text-sm font-bold text-navy-900">{s.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </div>

      {/* Wiring & API Endpoint */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="re-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <Cpu className="h-4 w-4 text-brand-600" />
              ESP32 Pin Wiring Specification
            </h3>
            <p className="text-xs text-slate-500">From RoadEye Report Table 3.1 &amp; Section 3.3</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Module</th>
                  <th className="px-4 py-3">Pin</th>
                  <th className="px-4 py-3">ESP32 DevKit</th>
                  <th className="px-5 py-3">Interface</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {wiring.map((w) => (
                  <tr key={`${w.module}-${w.pin}`}>
                    <td className="px-5 py-3 font-semibold text-navy-900">{w.module}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">{w.pin}</td>
                    <td className="px-4 py-3 font-mono font-semibold text-brand-700">{w.esp32}</td>
                    <td className="px-5 py-3 text-slate-600">{w.iface}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="re-card overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 bg-navy-900 text-white">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Terminal className="h-4 w-4 text-brand-400" />
              Live ESP32 HTTP Ingestion Contract
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Firmware located in <code className="font-mono text-brand-300">firmware/roadeye_esp32/roadeye_esp32.ino</code>
            </p>
          </div>
          <pre className="flex-1 bg-navy-950 text-sky-200 p-5 text-[11px] font-mono leading-relaxed overflow-x-auto">
            {samplePayload}
          </pre>
        </div>
      </div>

      {/* Team & Safety notice */}
      <div className="re-card p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-navy-900">Safety &amp; Calibration Guidelines</h3>
          <div className="flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <p>
              Mount the MPU6050 firmly with a consistent axis orientation relative to the chassis. Recalibrate{' '}
              <code className="font-mono bg-slate-100 px-1 rounded">THRESHOLD_DELTA_G</code> for your test surface and
              speed. Never test by deliberately driving over dangerous potholes or operating equipment while driving.
            </p>
          </div>
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-navy-900">Project Team (KPRIET · Chemical Engineering)</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>Members:</strong> Shobika R (26CH045), Sanjana CM (26CH137), Sabarish Manikandan S (26MI042),
            Dhanvanth S R (26MI009), Sarvesh S (26AD144).<br />
            <strong>Supervisor:</strong> Dr. R. Jagadeeswari &nbsp;|&nbsp; <strong>HOD:</strong> Dr. M. S. Karthikeyan
          </p>
        </div>
      </div>
    </div>
  );
}
