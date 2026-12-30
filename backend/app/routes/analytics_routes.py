from collections import defaultdict
from datetime import datetime, timedelta, timezone
from flask import Blueprint, jsonify
from ..models import RoadEvent, ValidationRecord, Device

analytics_bp = Blueprint("analytics", __name__)


@analytics_bp.route("/summary", methods=["GET"])
def get_summary():
    events = RoadEvent.query.all()
    total = len(events)
    verified = sum(1 for e in events if e.status == "verified")
    pending = sum(1 for e in events if e.status == "pending")
    false_positive = sum(1 for e in events if e.status == "false_positive")

    high = sum(1 for e in events if e.severity == "High")
    medium = sum(1 for e in events if e.severity == "Medium")
    low = sum(1 for e in events if e.severity == "Low")

    hardware_count = sum(1 for e in events if e.data_origin == "hardware")
    simulated_count = sum(1 for e in events if e.data_origin == "simulated")
    manual_count = sum(1 for e in events if e.data_origin == "manual")

    avg_peak = round(sum(e.peak_accel_g for e in events) / total, 2) if total else 0.0

    # Daily trend over last 7 days
    now = datetime.now(timezone.utc)
    day_buckets = {}
    for offset in range(6, -1, -1):
        d = (now - timedelta(days=offset)).strftime("%b %d")
        day_buckets[d] = {"date": d, "total": 0, "verified": 0, "pending": 0, "false_positive": 0}

    for e in events:
        dt = e.detected_at
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        key = dt.strftime("%b %d")
        if key in day_buckets:
            day_buckets[key]["total"] += 1
            day_buckets[key][e.status] += 1

    # Hotspot aggregation by road segment / location
    segment_counts = defaultdict(lambda: {"segment": "", "count": 0, "high": 0, "medium": 0, "low": 0})
    for e in events:
        seg = e.road_segment or e.location_name
        segment_counts[seg]["segment"] = seg
        segment_counts[seg]["count"] += 1
        segment_counts[seg][e.severity.lower()] += 1
    top_segments = sorted(segment_counts.values(), key=lambda x: x["count"], reverse=True)[:6]

    # Recent activity
    recent = (
        RoadEvent.query.order_by(RoadEvent.detected_at.desc()).limit(6).all()
    )

    device = Device.query.first()
    val_total = ValidationRecord.query.count()
    val_labelled = ValidationRecord.query.filter(
        ValidationRecord.ground_truth_label.in_(["pothole", "non_pothole"])
    ).count()

    return jsonify({
        "kpis": {
            "total_events": total,
            "verified_potholes": verified,
            "pending_reports": pending,
            "false_positives": false_positive,
            "high_severity": high,
            "medium_severity": medium,
            "low_severity": low,
            "avg_peak_accel_g": avg_peak,
            "hardware_events": hardware_count,
            "simulated_events": simulated_count,
            "manual_events": manual_count,
            "validation_rows": val_total,
            "validation_labelled": val_labelled,
        },
        "severity_distribution": [
            {"name": "High (Provisional)", "value": high, "color": "#ef4444"},
            {"name": "Medium (Provisional)", "value": medium, "color": "#f59e0b"},
            {"name": "Low (Provisional)", "value": low, "color": "#2563eb"},
        ],
        "status_distribution": [
            {"name": "Verified", "value": verified, "color": "#10b981"},
            {"name": "Pending Review", "value": pending, "color": "#3b82f6"},
            {"name": "False Positive", "value": false_positive, "color": "#64748b"},
        ],
        "daily_trend": list(day_buckets.values()),
        "top_segments": top_segments,
        "recent_events": [e.to_dict() for e in recent],
        "device_summary": device.to_dict() if device else None,
        "data_notice": (
            "Dataset contains simulated demonstration records clearly tagged as SIMULATED. "
            "No unmeasured accuracy claims are reported."
        ),
    })
