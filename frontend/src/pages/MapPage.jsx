import React, { useEffect, useState, useCallback } from 'react';
import { Filter, MapPin, RefreshCw, Search } from 'lucide-react';
import { eventService } from '../services/dataService';
import RoadMapView from '../components/map/RoadMapView';
import EventDetailModal from '../components/reports/EventDetailModal';
import { DemoDisclaimerBanner, SeverityBadge, StatusBadge, OriginBadge } from '../components/common/Badges';

export default function MapPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', severity: '', status: '', origin: '' });
  const [selectedEvent, setSelectedEvent] = useState(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search) params.search = filters.search;
      if (filters.severity) params.severity = filters.severity;
      if (filters.status) params.status = filters.status;
      if (filters.origin) params.origin = filters.origin;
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

  return (
    <div className="space-y-5">
      <DemoDisclaimerBanner compact />

      {/* Filters bar */}
      <div className="re-card p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            className="re-input pl-9 py-2"
            placeholder="Filter by road, location, or event code..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Filter className="h-3.5 w-3.5" />
          </div>
          <select
            className="re-input py-2 w-auto"
            value={filters.severity}
            onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value }))}
          >
            <option value="">All Severities</option>
            <option value="High">High (Prov.)</option>
            <option value="Medium">Medium (Prov.)</option>
            <option value="Low">Low (Prov.)</option>
          </select>
          <select
            className="re-input py-2 w-auto"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="verified">Verified</option>
            <option value="false_positive">False Positive</option>
          </select>
          <select
            className="re-input py-2 w-auto"
            value={filters.origin}
            onChange={(e) => setFilters((f) => ({ ...f, origin: e.target.value }))}
          >
            <option value="">All Sources</option>
            <option value="hardware">Hardware Only</option>
            <option value="simulated">Simulated Demo</option>
            <option value="manual">Manual Entry</option>
          </select>
          <button onClick={loadEvents} className="re-btn-secondary py-2 px-3 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main map + sidebar list */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
        <div className="xl:col-span-3">
          <RoadMapView events={events} height="580px" onSelectEvent={setSelectedEvent} />
        </div>

        <div className="re-card flex flex-col max-h-[580px] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-brand-600" />
              Mapped Events
            </h3>
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">
              {events.length}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {events.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No events match your current filters.
              </div>
            ) : (
              events.map((ev) => (
                <button
                  key={ev.id}
                  onClick={() => setSelectedEvent(ev)}
                  className="w-full text-left px-4 py-3 hover:bg-brand-50/50 transition space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-brand-700">
                      {ev.event_code}
                    </span>
                    <SeverityBadge severity={ev.severity} />
                  </div>
                  <p className="text-xs font-semibold text-navy-900 line-clamp-1">{ev.title}</p>
                  <p className="text-[11px] text-slate-500 truncate">{ev.location_name}</p>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <StatusBadge status={ev.status} />
                    <OriginBadge origin={ev.data_origin} />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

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
