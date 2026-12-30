import random
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify, current_app
from ..models import db, Device, TelemetryLog, RoadEvent
from ..detector import default_detector
from ..hardware import compute_device_health
from .event_routes import _next_event_code

telemetry_bp = Blueprint("telemetry", __name__)


def _get_primary_device(device_uid="ESP32-ROADEYE-01"):
    device = Device.query.filter_by(device_uid=device_uid).first()
    if not device:
        device = Device(
            device_uid=device_uid,
            name="RoadEye Prototype Unit #1",
            connection_mode="simulated",
            is_online=False,
            gps_fix=False,
        )
        db.session.add(device)
        db.session.flush()
    return device


@telemetry_bp.route("/status", methods=["GET"])
def get_status():
    device = _get_primary_device()
    health = compute_device_health(device)
    latest_log = TelemetryLog.query.order_by(TelemetryLog.recorded_at.desc()).first()
    latest_event = RoadEvent.query.order_by(RoadEvent.detected_at.desc()).first()
    recent_logs = (
        TelemetryLog.query.order_by(TelemetryLog.recorded_at.desc()).limit(35).all()
    )

    return jsonify({
        "device": device.to_dict(),
        "health": health,
        "latest_reading": latest_log.to_dict() if latest_log else None,
        "latest_event": latest_event.to_dict() if latest_event else None,
        "recent_readings": [r.to_dict() for r in reversed(recent_logs)],
    })


@telemetry_bp.route("/ingest", methods=["POST"])
def ingest_hardware_telemetry():
    """
    Production endpoint for real ESP32 + MPU6050 + NEO-6M HTTP POST telemetry.
    Requires X-Device-Key header matching DEVICE_API_KEY.
    """
    api_key = request.headers.get("X-Device-Key", "")
    if api_key != current_app.config["DEVICE_API_KEY"]:
        return jsonify({"error": "Invalid or missing X-Device-Key."}), 401

    data = request.get_json(silent=True) or {}
    try:
        ax = float(data["accel_x"])
        ay = float(data["accel_y"])
        az = float(data["accel_z"])
        gx = float(data.get("gyro_x", 0.0))
        gy = float(data.get("gyro_y", 0.0))
        gz = float(data.get("gyro_z", 0.0))
        baseline_z = float(data.get("baseline_z", 1.0))
        speed_kmh = float(data.get("speed_kmh", 0.0))
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "accel_x, accel_y, and accel_z numeric fields are required."}), 400

    device = _get_primary_device(data.get("device_uid", "ESP32-ROADEYE-01"))
    gps_fix = bool(data.get("gps_fix", False))
    lat = data.get("latitude")
    lng = data.get("longitude")
    lat = float(lat) if lat is not None else current_app.config["DEFAULT_TEST_LAT"]
    lng = float(lng) if lng is not None else current_app.config["DEFAULT_TEST_LNG"]
    coord_source = data.get("coordinate_source") or ("live_gps" if gps_fix else "fixed_test")
    data_origin = "hardware"

    result = default_detector.evaluate(
        ax=ax, ay=ay, az=az, gx=gx, gy=gy, gz=gz,
        baseline_z=baseline_z, speed_kmh=speed_kmh,
        force_candidate=bool(data.get("candidate_event", False)),
    )

    now = datetime.now(timezone.utc)
    device.connection_mode = "live_http"
    device.is_online = True
    device.gps_fix = gps_fix
    device.satellites = int(data.get("satellites", 0))
    device.last_lat = lat
    device.last_lng = lng
    device.last_seen_at = now

    log = TelemetryLog(
        device_id=device.id,
        accel_x=ax, accel_y=ay, accel_z=az,
        gyro_x=gx, gyro_y=gy, gyro_z=gz,
        magnitude_g=result.magnitude_g,
        latitude=lat, longitude=lng,
        gps_fix=gps_fix,
        data_origin=data_origin,
        triggered_event=result.is_candidate,
        recorded_at=now,
    )
    db.session.add(log)

    created_event = None
    if result.is_candidate:
        created_event = RoadEvent(
            event_code=_next_event_code(),
            title=f"Hardware candidate impact ({result.severity} provisional)",
            location_name=data.get("location_name") or (
                f"GPS {lat:.5f}, {lng:.5f}" if gps_fix else "Fixed Indoor Test Coordinate"
            ),
            road_segment=data.get("road_segment", "Live ESP32 Feed"),
            latitude=lat,
            longitude=lng,
            coordinate_source=coord_source,
            data_origin="hardware",
            severity=result.severity or "Low",
            confidence=result.confidence,
            status="pending",
            event_type=result.suggested_type,
            peak_accel_g=result.peak_accel_g,
            baseline_z_g=baseline_z,
            delta_z_g=result.delta_z_g,
            accel_x=ax, accel_y=ay, accel_z=az,
            gyro_x=gx, gyro_y=gy, gyro_z=gz,
            speed_kmh=speed_kmh,
            duration_ms=int(data.get("duration_ms", 160)),
            sample_count=int(data.get("sample_count", 8)),
            notes=result.reason,
            device_id=device.id,
            detected_at=now,
        )
        db.session.add(created_event)

    db.session.commit()
    return jsonify({
        "reading": log.to_dict(),
        "detection": {
            "is_candidate": result.is_candidate,
            "severity": result.severity,
            "confidence": result.confidence,
            "delta_z_g": result.delta_z_g,
            "reason": result.reason,
        },
        "event": created_event.to_dict() if created_event else None,
    }), 201 if created_event else 200


@telemetry_bp.route("/simulate", methods=["POST"])
def simulate_reading():
    """
    EXPLICITLY LABELLED demonstration simulator.
    Generates synthetic IMU telemetry (`data_origin='simulated'`) for classroom
    demos when real ESP32 hardware is not attached.
    """
    data = request.get_json(silent=True) or {}
    spike_type = (data.get("spike_type") or "normal").lower()
    create_event = bool(data.get("record_event", True))

    device = _get_primary_device()
    base_lat = current_app.config["DEFAULT_TEST_LAT"]
    base_lng = current_app.config["DEFAULT_TEST_LNG"]
    lat = round(base_lat + random.uniform(-0.028, 0.028), 6)
    lng = round(base_lng + random.uniform(-0.032, 0.032), 6)

    if spike_type == "high":
        ax, ay, az = random.uniform(-0.35, 0.35), random.uniform(-0.4, 0.4), random.uniform(2.75, 3.35)
        gx, gy, gz = random.uniform(20, 42), random.uniform(-25, 25), random.uniform(-15, 15)
        label = "Simulated Severe Pothole Impulse"
    elif spike_type == "medium":
        ax, ay, az = random.uniform(-0.22, 0.22), random.uniform(-0.25, 0.25), random.uniform(2.08, 2.55)
        gx, gy, gz = random.uniform(12, 26), random.uniform(-15, 15), random.uniform(-9, 9)
        label = "Simulated Moderate Surface Dip"
    elif spike_type == "low":
        ax, ay, az = random.uniform(-0.15, 0.15), random.uniform(-0.15, 0.15), random.uniform(1.62, 1.92)
        gx, gy, gz = random.uniform(6, 14), random.uniform(-8, 8), random.uniform(-6, 6)
        label = "Simulated Minor Surface Ripple"
    elif spike_type == "speed_bump":
        ax, ay, az = random.uniform(-0.12, 0.12), random.uniform(-0.08, 0.08), random.uniform(1.88, 2.18)
        gx, gy, gz = random.uniform(66, 84), random.uniform(-8, 8), random.uniform(-4, 4)
        label = "Simulated Speed Bump (False-Positive Test)"
    else:
        ax = random.uniform(-0.08, 0.08)
        ay = random.uniform(-0.08, 0.08)
        az = 1.0 + random.uniform(-0.12, 0.12)
        gx = random.uniform(-3.0, 3.0)
        gy = random.uniform(-3.0, 3.0)
        gz = random.uniform(-2.0, 2.0)
        label = "Simulated Baseline Cruising"

    speed_kmh = round(random.uniform(20.0, 42.0), 1)
    result = default_detector.evaluate(
        ax=ax, ay=ay, az=az, gx=gx, gy=gy, gz=gz,
        baseline_z=1.0, speed_kmh=speed_kmh,
        force_candidate=(spike_type in {"low", "medium", "high", "speed_bump"}),
    )

    now = datetime.now(timezone.utc)
    log = TelemetryLog(
        device_id=device.id,
        accel_x=ax, accel_y=ay, accel_z=az,
        gyro_x=gx, gyro_y=gy, gyro_z=gz,
        magnitude_g=result.magnitude_g,
        latitude=lat, longitude=lng,
        gps_fix=False,
        data_origin="simulated",
        triggered_event=result.is_candidate,
        recorded_at=now,
    )
    db.session.add(log)

    created_event = None
    if result.is_candidate and create_event:
        created_event = RoadEvent(
            event_code=_next_event_code(),
            title=label,
            location_name=data.get("location_name") or "Simulated Arasur–Avinashi Corridor",
            road_segment="Demo Mode Simulation",
            latitude=lat,
            longitude=lng,
            coordinate_source="simulated",
            data_origin="simulated",
            severity=result.severity or "Low",
            confidence=result.confidence,
            status="pending",
            event_type="speed_bump" if spike_type == "speed_bump" else result.suggested_type,
            peak_accel_g=result.peak_accel_g,
            baseline_z_g=1.0,
            delta_z_g=result.delta_z_g,
            accel_x=ax, accel_y=ay, accel_z=az,
            gyro_x=gx, gyro_y=gy, gyro_z=gz,
            speed_kmh=speed_kmh,
            duration_ms=random.randint(120, 290),
            sample_count=random.randint(6, 15),
            notes="[SIMULATED DEMO] Synthetic MPU6050 reading generated for evaluation. Not real hardware data.",
            device_id=device.id,
            detected_at=now,
        )
        db.session.add(created_event)

    db.session.commit()
    return jsonify({
        "reading": log.to_dict(),
        "data_origin": "simulated",
        "detection": {
            "is_candidate": result.is_candidate,
            "severity": result.severity,
            "confidence": result.confidence,
            "delta_z_g": result.delta_z_g,
            "reason": result.reason,
        },
        "event": created_event.to_dict() if created_event else None,
    })
