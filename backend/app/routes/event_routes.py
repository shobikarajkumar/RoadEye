import csv
import io
import os
import uuid
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify, current_app, send_from_directory, Response, g
from werkzeug.utils import secure_filename
from ..models import db, RoadEvent, Device
from ..auth import jwt_required, optional_jwt
from ..detector import default_detector

event_bp = Blueprint("events", __name__)

VALID_SEVERITIES = {"Low", "Medium", "High"}
VALID_STATUSES = {"pending", "verified", "false_positive"}
VALID_EVENT_TYPES = {"candidate_pothole", "speed_bump", "rough_patch", "braking", "unknown"}


def _next_event_code():
    count = RoadEvent.query.count() + 1
    while True:
        code = f"RE-2026-{count:04d}"
        if not RoadEvent.query.filter_by(event_code=code).first():
            return code
        count += 1


def _allowed_image(filename: str) -> bool:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    return ext in current_app.config["ALLOWED_IMAGE_EXTENSIONS"]


def _filtered_query():
    query = RoadEvent.query
    search = (request.args.get("search") or "").strip()
    severity = (request.args.get("severity") or "").strip()
    status = (request.args.get("status") or "").strip()
    origin = (request.args.get("origin") or "").strip()
    event_type = (request.args.get("event_type") or "").strip()

    if search:
        like = f"%{search}%"
        query = query.filter(
            db.or_(
                RoadEvent.event_code.ilike(like),
                RoadEvent.title.ilike(like),
                RoadEvent.location_name.ilike(like),
                RoadEvent.road_segment.ilike(like),
            )
        )
    if severity in VALID_SEVERITIES:
        query = query.filter(RoadEvent.severity == severity)
    if status in VALID_STATUSES:
        query = query.filter(RoadEvent.status == status)
    if origin in {"hardware", "simulated", "manual"}:
        query = query.filter(RoadEvent.data_origin == origin)
    if event_type in VALID_EVENT_TYPES:
        query = query.filter(RoadEvent.event_type == event_type)

    return query.order_by(RoadEvent.detected_at.desc())


@event_bp.route("", methods=["GET"])
def list_events():
    events = _filtered_query().all()
    return jsonify({
        "events": [e.to_dict() for e in events],
        "count": len(events),
    })


@event_bp.route("/export", methods=["GET"])
def export_events():
    fmt = (request.args.get("format") or "csv").lower()
    events = _filtered_query().all()

    if fmt == "json":
        payload = {
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "disclaimer": "Events labelled data_origin='simulated' are demonstration data, not live ESP32 field measurements. Severity values are provisional.",
            "total": len(events),
            "events": [e.to_dict() for e in events],
        }
        return jsonify(payload)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Event Code", "Title", "Location", "Road Segment",
        "Latitude", "Longitude", "Coordinate Source", "Data Origin",
        "Provisional Severity", "Confidence", "Status", "Event Type",
        "Peak Accel (g)", "Delta Z (g)", "Speed (km/h)",
        "Duration (ms)", "Detected At (UTC)", "Reviewed By", "Review Notes"
    ])
    for e in events:
        d = e.to_dict()
        writer.writerow([
            d["event_code"], d["title"], d["location_name"], d["road_segment"],
            d["latitude"], d["longitude"], d["coordinate_source"], d["data_origin"],
            d["severity"], d["confidence"], d["status"], d["event_type"],
            d["peak_accel_g"], d["delta_z_g"], d["speed_kmh"],
            d["duration_ms"], d["detected_at"], d["reviewed_by"] or "", d["review_notes"],
        ])

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": f"attachment; filename=roadeye_events_{timestamp}.csv"},
    )


@event_bp.route("/<int:event_id>", methods=["GET"])
def get_event(event_id: int):
    event = db.session.get(RoadEvent, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404
    return jsonify({"event": event.to_dict()})


@event_bp.route("", methods=["POST"])
@optional_jwt
def create_event():
    data = request.get_json(silent=True) or {}
    try:
        latitude = float(data.get("latitude", current_app.config["DEFAULT_TEST_LAT"]))
        longitude = float(data.get("longitude", current_app.config["DEFAULT_TEST_LNG"]))
        accel_x = float(data.get("accel_x", 0.0))
        accel_y = float(data.get("accel_y", 0.0))
        accel_z = float(data.get("accel_z", 2.1))
        gyro_x = float(data.get("gyro_x", 0.0))
        gyro_y = float(data.get("gyro_y", 0.0))
        gyro_z = float(data.get("gyro_z", 0.0))
        speed_kmh = float(data.get("speed_kmh", 25.0))
        duration_ms = int(data.get("duration_ms", 160))
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid numeric sensor or coordinate fields."}), 400

    if not (-90.0 <= latitude <= 90.0 and -180.0 <= longitude <= 180.0):
        return jsonify({"error": "Latitude must be -90..90 and longitude -180..180."}), 400

    title = (data.get("title") or "Candidate road-surface event").strip()[:160]
    location_name = (data.get("location_name") or "Unlabelled Location").strip()[:200]
    road_segment = (data.get("road_segment") or "").strip()[:160]
    data_origin = data.get("data_origin", "manual")
    if data_origin not in {"hardware", "simulated", "manual"}:
        data_origin = "manual"
    coord_source = data.get("coordinate_source", "fixed_test" if data_origin != "hardware" else "live_gps")
    if coord_source not in {"live_gps", "fixed_test", "simulated"}:
        coord_source = "fixed_test"

    detection = default_detector.evaluate(
        ax=accel_x, ay=accel_y, az=accel_z,
        gx=gyro_x, gy=gyro_y, gz=gyro_z,
        baseline_z=float(data.get("baseline_z_g", 1.0)),
        speed_kmh=speed_kmh,
        force_candidate=True,
    )

    severity = data.get("severity")
    if severity not in VALID_SEVERITIES:
        severity = detection.severity or "Low"

    event_type = data.get("event_type")
    if event_type not in VALID_EVENT_TYPES:
        event_type = detection.suggested_type

    device = Device.query.filter_by(device_uid=data.get("device_uid", "ESP32-ROADEYE-01")).first()

    event = RoadEvent(
        event_code=_next_event_code(),
        title=title,
        location_name=location_name,
        road_segment=road_segment,
        latitude=latitude,
        longitude=longitude,
        coordinate_source=coord_source,
        data_origin=data_origin,
        severity=severity,
        confidence=float(data.get("confidence", detection.confidence)),
        status="pending",
        event_type=event_type,
        peak_accel_g=float(data.get("peak_accel_g", detection.peak_accel_g)),
        baseline_z_g=float(data.get("baseline_z_g", 1.0)),
        delta_z_g=detection.delta_z_g,
        accel_x=accel_x,
        accel_y=accel_y,
        accel_z=accel_z,
        gyro_x=gyro_x,
        gyro_y=gyro_y,
        gyro_z=gyro_z,
        speed_kmh=speed_kmh,
        duration_ms=duration_ms,
        sample_count=int(data.get("sample_count", max(1, duration_ms // 20))),
        notes=(data.get("notes") or detection.reason).strip(),
        device_id=device.id if device else None,
        reported_by_id=g.current_user.id if g.current_user else None,
        detected_at=datetime.now(timezone.utc),
    )
    db.session.add(event)
    db.session.commit()
    return jsonify({"event": event.to_dict()}), 201


@event_bp.route("/<int:event_id>/review", methods=["PATCH"])
@jwt_required
def review_event(event_id: int):
    event = db.session.get(RoadEvent, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404

    data = request.get_json(silent=True) or {}
    new_status = data.get("status")
    if new_status not in VALID_STATUSES:
        return jsonify({"error": "Status must be pending, verified, or false_positive."}), 400

    event.status = new_status
    if data.get("severity") in VALID_SEVERITIES:
        event.severity = data["severity"]
    if data.get("event_type") in VALID_EVENT_TYPES:
        event.event_type = data["event_type"]
    if "review_notes" in data:
        event.review_notes = (data.get("review_notes") or "").strip()[:1000]

    event.reviewed_by_id = g.current_user.id
    event.reviewed_at = datetime.now(timezone.utc)
    db.session.commit()
    return jsonify({"event": event.to_dict(), "message": f"Event marked as {new_status}."})


@event_bp.route("/<int:event_id>/image", methods=["POST"])
@jwt_required
def upload_event_image(event_id: int):
    event = db.session.get(RoadEvent, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404

    if "image" not in request.files:
        return jsonify({"error": "No image file provided."}), 400

    file = request.files["image"]
    if not file.filename or not _allowed_image(file.filename):
        return jsonify({"error": "Allowed formats: PNG, JPG, JPEG, WEBP."}), 400

    safe_name = secure_filename(file.filename)
    ext = safe_name.rsplit(".", 1)[-1].lower()
    stored_name = f"{event.event_code}_{uuid.uuid4().hex[:8]}.{ext}"
    save_path = os.path.join(current_app.config["UPLOAD_FOLDER"], stored_name)
    file.save(save_path)

    # Remove old image if replaced
    if event.image_filename:
        old_path = os.path.join(current_app.config["UPLOAD_FOLDER"], event.image_filename)
        if os.path.exists(old_path):
            try:
                os.remove(old_path)
            except OSError:
                pass

    event.image_filename = stored_name
    db.session.commit()
    return jsonify({"event": event.to_dict(), "message": "Evidence photograph uploaded."})


@event_bp.route("/<int:event_id>/image", methods=["GET"])
def get_event_image(event_id: int):
    event = db.session.get(RoadEvent, event_id)
    if not event or not event.image_filename:
        return jsonify({"error": "No image attached to this event."}), 404
    return send_from_directory(current_app.config["UPLOAD_FOLDER"], event.image_filename)


@event_bp.route("/<int:event_id>", methods=["DELETE"])
@jwt_required
def delete_event(event_id: int):
    if g.current_user.role != "admin":
        return jsonify({"error": "Only administrators can delete events."}), 403
    event = db.session.get(RoadEvent, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404
    db.session.delete(event)
    db.session.commit()
    return jsonify({"message": "Event deleted."})
