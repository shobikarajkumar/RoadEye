import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  Upload,
  MapPin,
  Gauge,
  Calendar,
  AlertTriangle,
  Trash2,
  Image as ImageIcon,
  ShieldAlert,
} from 'lucide-react';
import { SeverityBadge, StatusBadge, OriginBadge, CoordSourceBadge } from '../common/Badges';
import { eventService } from '../../services/dataService';
import { getImageUrl, extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function EventDetailModal({ event, onClose, onUpdated, onDeleted }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const [reviewNotes, setReviewNotes] = useState(event?.review_notes || '');
  const [severity, setSeverity] = useState(event?.severity || 'Low');
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  if (!event) return null;

  const handleReview = async (status) => {
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await eventService.review(event.id, {
        status,
        severity,
        review_notes: reviewNotes,
      });
      setFeedback({ type: 'success', text: `Event updated to ${status.replace('_', ' ')}.` });
      if (onUpdated) onUpdated(res.event);
    } catch (err) {
      setFeedback({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploading(true);
    try {
      const res = await eventService.uploadImage(event.id, file);
      setFeedback({ type: 'success', text: 'Evidence photograph attached.' });
      if (onUpdated) onUpdated(res.event);
    } catch (err) {
      setFeedback({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete event ${event.event_code}? This cannot be undone.`)) return;
    try {
      await eventService.delete(event.id);
      if (onDeleted) onDeleted(event.id);
      onClose();
    } catch (err) {
      setFeedback({ type: 'error', text: extractErrorMessage(err) });
    }
  };

  const imgSrc = getImageUrl(event.image_url);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/65 backdrop-blur-sm">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-navy-900 px-6 py-4 text-white">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-xs font-semibold text-brand-400">{event.event_code}</span>
              <OriginBadge origin={event.data_origin} />
              <CoordSourceBadge source={event.coordinate_source} />
            </div>
            <h2 className="text-lg font-bold leading-snug">{event.title}</h2>
            <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-brand-400" />
              {event.location_name} {event.road_segment ? `• ${event.road_segment}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {feedback && (
            <div
              className={`rounded-xl px-4 py-2.5 text-sm font-medium border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Status & key badges */}
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status={event.status} />
            <SeverityBadge severity={event.severity} provisional />
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              <Gauge className="h-3.5 w-3.5 text-brand-600" />
              Heuristic Conf: {Math.round(event.confidence * 100)}%
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              {new Date(event.detected_at).toLocaleString()}
            </span>
          </div>

          {/* Sensor Telemetry Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Peak Accel (g)', value: `${event.peak_accel_g} g` },
              { label: 'Vertical Δz (g)', value: `${event.delta_z_g} g` },
              { label: 'Est. Speed', value: `${event.speed_kmh} km/h` },
              { label: 'Impact Duration', value: `${event.duration_ms} ms` },
              { label: 'Accel X / Y / Z', value: `${event.accel_x} / ${event.accel_y} / ${event.accel_z}` },
              { label: 'Gyro X / Y / Z (°/s)', value: `${event.gyro_x} / ${event.gyro_y} / ${event.gyro_z}` },
              { label: 'Latitude', value: Number(event.latitude).toFixed(6) },
              { label: 'Longitude', value: Number(event.longitude).toFixed(6) },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {item.label}
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-navy-900">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/60 px-3.5 py-2.5 text-xs text-navy-800">
            <AlertTriangle className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
            <span>
              <strong>Detection Note:</strong> {event.notes || 'Candidate event flagged by vertical IMU deviation.'}{' '}
              Human inspection is required to rule out speed bumps, braking, turning, or loose mounting.
            </span>
          </div>

          {/* Evidence photograph */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-brand-600" />
                Road Photograph Evidence
              </h3>
              {isAuthenticated && (
                <label className="re-btn-secondary py-1.5 px-3 text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Uploading...' : imgSrc ? 'Replace Photo' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                  />
                </label>
              )}
            </div>
            {imgSrc ? (
              <img
                src={imgSrc}
                alt={`Evidence for ${event.event_code}`}
                className="w-full max-h-64 object-cover rounded-xl border border-slate-200"
              />
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-8 text-center text-xs text-slate-500">
                No photograph attached yet. {isAuthenticated ? 'Click "Upload Photo" to attach field evidence.' : 'Sign in to attach road photographs.'}
              </div>
            )}
          </div>

          {/* Human Verification Panel */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-brand-600" />
                Human Verification Workflow
              </h3>
              {event.reviewed_by && (
                <span className="text-[11px] text-slate-500">
                  Last reviewed by <strong>{event.reviewed_by}</strong>
                </span>
              )}
            </div>

            {isAuthenticated ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Provisional Severity
                    </label>
                    <select
                      className="re-input py-2"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value)}
                    >
                      <option value="Low">Low (Provisional)</option>
                      <option value="Medium">Medium (Provisional)</option>
                      <option value="High">High (Provisional)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Reviewer Notes
                    </label>
                    <input
                      type="text"
                      className="re-input py-2"
                      placeholder="e.g., Confirmed pothole after visual check / speed bump false positive"
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleReview('verified')}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Verify Pothole
                    </button>
                    <button
                      onClick={() => handleReview('false_positive')}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-700 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white transition"
                    >
                      <XCircle className="h-4 w-4" />
                      Mark False Positive
                    </button>
                    <button
                      onClick={() => handleReview('pending')}
                      disabled={submitting}
                      className="re-btn-secondary py-2 px-3 text-xs"
                    >
                      Reset to Pending
                    </button>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={handleDelete}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-600">
                Sign in with a reviewer or admin account to verify candidate detections, mark false positives, or upload evidence photos.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
