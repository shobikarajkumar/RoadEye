from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()


def utcnow():
    return datetime.now(timezone.utc)


def isoformat_utc(dt):
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc).isoformat()
    return dt.isoformat()


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(32), nullable=False, default="reviewer")
    department = db.Column(db.String(120), default="Field Inspection Team")
    phone = db.Column(db.String(40), default="")
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)
    last_login_at = db.Column(db.DateTime, nullable=True)

    def set_password(self, raw_password: str):
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "department": self.department or "",
            "phone": self.phone or "",
            "created_at": isoformat_utc(self.created_at),
            "last_login_at": isoformat_utc(self.last_login_at),
        }


class Device(db.Model):
    __tablename__ = "devices"

    id = db.Column(db.Integer, primary_key=True)
    device_uid = db.Column(db.String(80), unique=True, nullable=False, index=True)
    name = db.Column(db.String(120), nullable=False)
    controller_type = db.Column(db.String(60), nullable=False, default="ESP32")
    imu_sensor = db.Column(db.String(60), nullable=False, default="MPU6050")
    gps_module = db.Column(db.String(60), nullable=False, default="NEO-6M")
    connection_mode = db.Column(db.String(32), nullable=False, default="simulated")
    is_online = db.Column(db.Boolean, default=False, nullable=False)
    gps_fix = db.Column(db.Boolean, default=False, nullable=False)
    satellites = db.Column(db.Integer, default=0, nullable=False)
    threshold_g = db.Column(db.Float, default=1.85, nullable=False)
    sampling_hz = db.Column(db.Integer, default=50, nullable=False)
    last_lat = db.Column(db.Float, nullable=True)
    last_lng = db.Column(db.Float, nullable=True)
    last_seen_at = db.Column(db.DateTime, nullable=True)
    notes = db.Column(db.Text, default="")
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "device_uid": self.device_uid,
            "name": self.name,
            "controller_type": self.controller_type,
            "imu_sensor": self.imu_sensor,
            "gps_module": self.gps_module,
            "connection_mode": self.connection_mode,
            "is_online": self.is_online,
            "gps_fix": self.gps_fix,
            "satellites": self.satellites,
            "threshold_g": self.threshold_g,
            "sampling_hz": self.sampling_hz,
            "last_lat": self.last_lat,
            "last_lng": self.last_lng,
            "last_seen_at": isoformat_utc(self.last_seen_at),
            "notes": self.notes or "",
            "created_at": isoformat_utc(self.created_at),
        }


class RoadEvent(db.Model):
    __tablename__ = "road_events"

    id = db.Column(db.Integer, primary_key=True)
    event_code = db.Column(db.String(40), unique=True, nullable=False, index=True)
    title = db.Column(db.String(160), nullable=False)
    location_name = db.Column(db.String(200), nullable=False)
    road_segment = db.Column(db.String(160), default="")
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    coordinate_source = db.Column(db.String(32), nullable=False, default="simulated")
    data_origin = db.Column(db.String(32), nullable=False, default="simulated")
    severity = db.Column(db.String(16), nullable=False, default="Low", index=True)
    confidence = db.Column(db.Float, nullable=False, default=0.5)
    status = db.Column(db.String(24), nullable=False, default="pending", index=True)
    event_type = db.Column(db.String(40), nullable=False, default="candidate_pothole")

    peak_accel_g = db.Column(db.Float, nullable=False)
    baseline_z_g = db.Column(db.Float, nullable=False, default=1.0)
    delta_z_g = db.Column(db.Float, nullable=False, default=0.0)
    accel_x = db.Column(db.Float, nullable=False, default=0.0)
    accel_y = db.Column(db.Float, nullable=False, default=0.0)
    accel_z = db.Column(db.Float, nullable=False, default=1.0)
    gyro_x = db.Column(db.Float, nullable=False, default=0.0)
    gyro_y = db.Column(db.Float, nullable=False, default=0.0)
    gyro_z = db.Column(db.Float, nullable=False, default=0.0)
    speed_kmh = db.Column(db.Float, nullable=False, default=0.0)
    duration_ms = db.Column(db.Integer, nullable=False, default=0)
    sample_count = db.Column(db.Integer, nullable=False, default=1)

    image_filename = db.Column(db.String(255), nullable=True)
    notes = db.Column(db.Text, default="")
    review_notes = db.Column(db.Text, default="")

    device_id = db.Column(db.Integer, db.ForeignKey("devices.id"), nullable=True)
    reported_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    reviewed_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    reviewed_at = db.Column(db.DateTime, nullable=True)
    detected_at = db.Column(db.DateTime, default=utcnow, nullable=False, index=True)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    device = db.relationship("Device", foreign_keys=[device_id])
    reported_by = db.relationship("User", foreign_keys=[reported_by_id])
    reviewed_by = db.relationship("User", foreign_keys=[reviewed_by_id])

    def to_dict(self):
        return {
            "id": self.id,
            "event_code": self.event_code,
            "title": self.title,
            "location_name": self.location_name,
            "road_segment": self.road_segment or "",
            "latitude": round(self.latitude, 6),
            "longitude": round(self.longitude, 6),
            "coordinate_source": self.coordinate_source,
            "data_origin": self.data_origin,
            "severity": self.severity,
            "severity_note": "Provisional sensor-based estimate — requires human inspection",
            "confidence": round(self.confidence, 2),
            "status": self.status,
            "event_type": self.event_type,
            "peak_accel_g": round(self.peak_accel_g, 3),
            "baseline_z_g": round(self.baseline_z_g, 3),
            "delta_z_g": round(self.delta_z_g, 3),
            "accel_x": round(self.accel_x, 3),
            "accel_y": round(self.accel_y, 3),
            "accel_z": round(self.accel_z, 3),
            "gyro_x": round(self.gyro_x, 2),
            "gyro_y": round(self.gyro_y, 2),
            "gyro_z": round(self.gyro_z, 2),
            "speed_kmh": round(self.speed_kmh, 1),
            "duration_ms": self.duration_ms,
            "sample_count": self.sample_count,
            "image_url": f"/api/events/{self.id}/image" if self.image_filename else None,
            "has_image": bool(self.image_filename),
            "notes": self.notes or "",
            "review_notes": self.review_notes or "",
            "device_uid": self.device.device_uid if self.device else None,
            "reported_by": self.reported_by.name if self.reported_by else "ESP32 Telemetry",
            "reviewed_by": self.reviewed_by.name if self.reviewed_by else None,
            "reviewed_at": isoformat_utc(self.reviewed_at),
            "detected_at": isoformat_utc(self.detected_at),
            "created_at": isoformat_utc(self.created_at),
        }


class ValidationRecord(db.Model):
    __tablename__ = "validation_records"

    id = db.Column(db.Integer, primary_key=True)
    test_no = db.Column(db.String(32), unique=True, nullable=False)
    surface_event = db.Column(db.String(160), nullable=False)
    ground_truth_label = db.Column(db.String(32), nullable=False, default="pending")
    system_predicted = db.Column(db.String(32), nullable=False, default="pending")
    sensor_response = db.Column(db.String(160), default="To be measured")
    peak_accel_g = db.Column(db.Float, nullable=True)
    gps_test_location = db.Column(db.String(200), default="To be recorded")
    review_status = db.Column(db.String(32), nullable=False, default="Pending")
    data_origin = db.Column(db.String(32), nullable=False, default="simulated")
    notes = db.Column(db.Text, default="")
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "test_no": self.test_no,
            "surface_event": self.surface_event,
            "ground_truth_label": self.ground_truth_label,
            "system_predicted": self.system_predicted,
            "sensor_response": self.sensor_response or "To be measured",
            "peak_accel_g": round(self.peak_accel_g, 3) if self.peak_accel_g is not None else None,
            "gps_test_location": self.gps_test_location or "To be recorded",
            "review_status": self.review_status,
            "data_origin": self.data_origin,
            "notes": self.notes or "",
            "created_at": isoformat_utc(self.created_at),
        }


class TelemetryLog(db.Model):
    __tablename__ = "telemetry_logs"

    id = db.Column(db.Integer, primary_key=True)
    device_id = db.Column(db.Integer, db.ForeignKey("devices.id"), nullable=True)
    accel_x = db.Column(db.Float, nullable=False)
    accel_y = db.Column(db.Float, nullable=False)
    accel_z = db.Column(db.Float, nullable=False)
    gyro_x = db.Column(db.Float, nullable=False, default=0.0)
    gyro_y = db.Column(db.Float, nullable=False, default=0.0)
    gyro_z = db.Column(db.Float, nullable=False, default=0.0)
    magnitude_g = db.Column(db.Float, nullable=False)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    gps_fix = db.Column(db.Boolean, default=False, nullable=False)
    data_origin = db.Column(db.String(32), nullable=False, default="simulated")
    triggered_event = db.Column(db.Boolean, default=False, nullable=False)
    recorded_at = db.Column(db.DateTime, default=utcnow, nullable=False, index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "accel_x": round(self.accel_x, 3),
            "accel_y": round(self.accel_y, 3),
            "accel_z": round(self.accel_z, 3),
            "gyro_x": round(self.gyro_x, 2),
            "gyro_y": round(self.gyro_y, 2),
            "gyro_z": round(self.gyro_z, 2),
            "magnitude_g": round(self.magnitude_g, 3),
            "latitude": round(self.latitude, 6) if self.latitude is not None else None,
            "longitude": round(self.longitude, 6) if self.longitude is not None else None,
            "gps_fix": self.gps_fix,
            "data_origin": self.data_origin,
            "triggered_event": self.triggered_event,
            "recorded_at": isoformat_utc(self.recorded_at),
        }
