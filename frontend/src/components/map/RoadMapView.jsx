import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

const SEVERITY_COLORS = {
  High: { fill: '#ef4444', stroke: '#991b1b' },
  Medium: { fill: '#f59e0b', stroke: '#92400e' },
  Low: { fill: '#2563eb', stroke: '#1e3a8a' },
};

const STATUS_LABELS = {
  verified: 'Verified',
  pending: 'Pending Review',
  false_positive: 'False Positive',
};

export default function RoadMapView({
  events = [],
  height = '520px',
  center = [11.061, 77.105],
  zoom = 12,
  onSelectEvent,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = [];

    events.forEach((ev) => {
      const lat = Number(ev.latitude);
      const lng = Number(ev.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      bounds.push([lat, lng]);
      const palette = SEVERITY_COLORS[ev.severity] || SEVERITY_COLORS.Low;
      const isFalsePos = ev.status === 'false_positive';

      const marker = L.circleMarker([lat, lng], {
        radius: ev.severity === 'High' ? 10 : ev.severity === 'Medium' ? 8 : 7,
        fillColor: isFalsePos ? '#64748b' : palette.fill,
        color: '#ffffff',
        weight: 2.5,
        opacity: 1,
        fillOpacity: isFalsePos ? 0.65 : 0.92,
      });

      const dt = ev.detected_at ? new Date(ev.detected_at).toLocaleString() : 'N/A';
      const originTag =
        ev.data_origin === 'hardware'
          ? '<span style="background:#d1fae5;color:#065f46;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;">HARDWARE</span>'
          : '<span style="background:#fef3c7;color:#92400e;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;">SIMULATED</span>';

      const popupHtml = `
        <div style="font-family:Inter,system-ui,sans-serif;overflow:hidden;">
          <div style="background:#0b162c;color:#fff;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span style="font-weight:700;font-size:12px;">${ev.event_code}</span>
            ${originTag}
          </div>
          <div style="padding:10px 12px;font-size:12px;color:#0f172a;line-height:1.45;">
            <p style="font-weight:700;margin:0 0 4px 0;font-size:13px;">${ev.title}</p>
            <p style="margin:0 0 6px 0;color:#475569;">${ev.location_name}</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 8px;background:#f8fafc;padding:6px 8px;border-radius:8px;border:1px solid #e2e8f0;margin-bottom:6px;">
              <div><span style="color:#64748b;font-size:10px;">SEVERITY</span><br/><strong style="color:${palette.fill};">${ev.severity} (Prov.)</strong></div>
              <div><span style="color:#64748b;font-size:10px;">STATUS</span><br/><strong>${STATUS_LABELS[ev.status] || ev.status}</strong></div>
              <div><span style="color:#64748b;font-size:10px;">PEAK ACCEL</span><br/><strong>${ev.peak_accel_g} g</strong></div>
              <div><span style="color:#64748b;font-size:10px;">SPEED</span><br/><strong>${ev.speed_kmh} km/h</strong></div>
            </div>
            <p style="margin:0;color:#64748b;font-size:11px;font-family:monospace;">${lat.toFixed(5)}, ${lng.toFixed(5)}</p>
            <p style="margin:2px 0 0 0;color:#64748b;font-size:11px;">${dt}</p>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        if (onSelectEvent) onSelectEvent(ev);
      });
      marker.addTo(group);
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }, [events, onSelectEvent]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200/80 shadow-card bg-slate-100">
      <div ref={containerRef} style={{ height, width: '100%' }} />
      {/* Floating map legend */}
      <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl bg-navy-900/90 backdrop-blur-md px-3.5 py-2 text-[11px] font-medium text-white shadow-lg border border-white/10">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white/40" /> High (Prov.)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white/40" /> Medium (Prov.)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-500 ring-2 ring-white/40" /> Low (Prov.)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-400 ring-2 ring-white/40" /> False Pos.
        </span>
      </div>
    </div>
  );
}
