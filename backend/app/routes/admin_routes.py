from flask import Blueprint, request, jsonify
from ..models import db, User, Device, RoadEvent, TelemetryLog
from ..auth import admin_required
from ..hardware import compute_device_health

admin_bp = Blueprint("admin", __name__)


@admin_bp.route("/overview", methods=["GET"])
@admin_required
def admin_overview():
    users = User.query.order_by(User.created_at.desc()).all()
    devices = Device.query.all()
    event_count = RoadEvent.query.count()
    telemetry_count = TelemetryLog.query.count()

    return jsonify({
        "users": [u.to_dict() for u in users],
        "devices": [
            {**d.to_dict(), "health": compute_device_health(d)}
            for d in devices
        ],
        "stats": {
            "total_users": len(users),
            "total_devices": len(devices),
            "total_events": event_count,
            "total_telemetry_logs": telemetry_count,
        },
    })


@admin_bp.route("/users/<int:user_id>/role", methods=["PATCH"])
@admin_required
def update_user_role(user_id: int):
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404
    data = request.get_json(silent=True) or {}
    role = data.get("role")
    if role not in {"admin", "reviewer", "operator"}:
        return jsonify({"error": "Invalid role. Use admin, reviewer, or operator."}), 400
    user.role = role
    db.session.commit()
    return jsonify({"user": user.to_dict(), "message": "User role updated."})


@admin_bp.route("/devices/<int:device_id>", methods=["PATCH"])
@admin_required
def update_device(device_id: int):
    device = db.session.get(Device, device_id)
    if not device:
        return jsonify({"error": "Device not found."}), 404
    data = request.get_json(silent=True) or {}
    if "threshold_g" in data:
        try:
            val = float(data["threshold_g"])
            if not (0.5 <= val <= 8.0):
                return jsonify({"error": "Threshold must be between 0.5g and 8.0g."}), 400
            device.threshold_g = val
        except ValueError:
            return jsonify({"error": "threshold_g must be a number."}), 400
    if "sampling_hz" in data:
        try:
            hz = int(data["sampling_hz"])
            if not (5 <= hz <= 200):
                return jsonify({"error": "Sampling rate must be 5–200 Hz."}), 400
            device.sampling_hz = hz
        except ValueError:
            return jsonify({"error": "sampling_hz must be an integer."}), 400
    if "notes" in data:
        device.notes = (data["notes"] or "").strip()[:500]
    db.session.commit()
    return jsonify({"device": device.to_dict(), "message": "Device configuration updated."})
