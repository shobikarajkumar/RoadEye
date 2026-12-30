-- =============================================================================
-- RoadEye Relational Database Schema (SQLite / PostgreSQL compatible)
-- Mirrors backend/app/models.py and Project Report Section 3.5 & Appendix I
-- =============================================================================

CREATE TABLE IF NOT EXISTS users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            VARCHAR(120) NOT NULL,
    email           VARCHAR(180) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(32)  NOT NULL DEFAULT 'reviewer', -- 'admin' | 'reviewer' | 'operator'
    department      VARCHAR(120) DEFAULT 'Field Inspection Team',
    phone           VARCHAR(40)  DEFAULT '',
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at   DATETIME
);

CREATE TABLE IF NOT EXISTS devices (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    device_uid      VARCHAR(80)  NOT NULL UNIQUE,
    name            VARCHAR(120) NOT NULL,
    controller_type VARCHAR(60)  NOT NULL DEFAULT 'ESP32',
    imu_sensor      VARCHAR(60)  NOT NULL DEFAULT 'MPU6050',
    gps_module      VARCHAR(60)  NOT NULL DEFAULT 'NEO-6M',
    connection_mode VARCHAR(32)  NOT NULL DEFAULT 'simulated', -- 'live_http' | 'live_serial' | 'simulated'
    is_online       BOOLEAN      NOT NULL DEFAULT 0,
    gps_fix         BOOLEAN      NOT NULL DEFAULT 0,
    satellites      INTEGER      NOT NULL DEFAULT 0,
    threshold_g     REAL         NOT NULL DEFAULT 1.85,
    sampling_hz     INTEGER      NOT NULL DEFAULT 50,
    last_lat        REAL,
    last_lng        REAL,
    last_seen_at    DATETIME,
    notes           TEXT         DEFAULT '',
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS road_events (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    event_code          VARCHAR(40)  NOT NULL UNIQUE, -- e.g. RE-2026-0001
    title               VARCHAR(160) NOT NULL,
    location_name       VARCHAR(200) NOT NULL,
    road_segment        VARCHAR(160) DEFAULT '',
    latitude            REAL         NOT NULL,
    longitude           REAL         NOT NULL,
    coordinate_source   VARCHAR(32)  NOT NULL DEFAULT 'simulated', -- 'live_gps' | 'fixed_test' | 'simulated'
    data_origin         VARCHAR(32)  NOT NULL DEFAULT 'simulated', -- 'hardware' | 'simulated' | 'manual'
    severity            VARCHAR(16)  NOT NULL DEFAULT 'Low',       -- provisional: 'Low' | 'Medium' | 'High'
    confidence          REAL         NOT NULL DEFAULT 0.50,        -- 0.0 to 1.0 heuristic score
    status              VARCHAR(24)  NOT NULL DEFAULT 'pending',   -- 'pending' | 'verified' | 'false_positive'
    event_type          VARCHAR(40)  NOT NULL DEFAULT 'candidate_pothole', -- 'candidate_pothole' | 'speed_bump' | 'rough_patch' | 'braking' | 'unknown'
    peak_accel_g        REAL         NOT NULL,
    baseline_z_g        REAL         NOT NULL DEFAULT 1.0,
    delta_z_g           REAL         NOT NULL DEFAULT 0.0,
    accel_x             REAL         NOT NULL DEFAULT 0.0,
    accel_y             REAL         NOT NULL DEFAULT 0.0,
    accel_z             REAL         NOT NULL DEFAULT 1.0,
    gyro_x              REAL         NOT NULL DEFAULT 0.0,
    gyro_y              REAL         NOT NULL DEFAULT 0.0,
    gyro_z              REAL         NOT NULL DEFAULT 0.0,
    speed_kmh           REAL         NOT NULL DEFAULT 0.0,
    duration_ms         INTEGER      NOT NULL DEFAULT 0,
    sample_count        INTEGER      NOT NULL DEFAULT 1,
    image_filename      VARCHAR(255),
    notes               TEXT         DEFAULT '',
    device_id           INTEGER      REFERENCES devices(id),
    reported_by_id      INTEGER      REFERENCES users(id),
    reviewed_by_id      INTEGER      REFERENCES users(id),
    review_notes        TEXT         DEFAULT '',
    reviewed_at         DATETIME,
    detected_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS validation_records (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    test_no             VARCHAR(32)  NOT NULL UNIQUE,
    surface_event       VARCHAR(160) NOT NULL,
    ground_truth_label  VARCHAR(32)  NOT NULL DEFAULT 'pending', -- 'pothole' | 'non_pothole' | 'pending'
    system_predicted    VARCHAR(32)  NOT NULL DEFAULT 'pending', -- 'alert' | 'no_alert' | 'pending'
    sensor_response     VARCHAR(160) DEFAULT 'To be measured',
    peak_accel_g        REAL,
    gps_test_location   VARCHAR(200) DEFAULT 'To be recorded',
    review_status       VARCHAR(32)  NOT NULL DEFAULT 'Pending', -- 'Pending' | 'Reviewed'
    data_origin         VARCHAR(32)  NOT NULL DEFAULT 'simulated',
    notes               TEXT         DEFAULT '',
    created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS telemetry_logs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id       INTEGER      REFERENCES devices(id),
    accel_x         REAL         NOT NULL,
    accel_y         REAL         NOT NULL,
    accel_z         REAL         NOT NULL,
    gyro_x          REAL         NOT NULL DEFAULT 0.0,
    gyro_y          REAL         NOT NULL DEFAULT 0.0,
    gyro_z          REAL         NOT NULL DEFAULT 0.0,
    magnitude_g     REAL         NOT NULL,
    latitude        REAL,
    longitude       REAL,
    gps_fix         BOOLEAN      NOT NULL DEFAULT 0,
    data_origin     VARCHAR(32)  NOT NULL DEFAULT 'simulated',
    triggered_event BOOLEAN      NOT NULL DEFAULT 0,
    recorded_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_events_status ON road_events(status);
CREATE INDEX IF NOT EXISTS idx_events_severity ON road_events(severity);
CREATE INDEX IF NOT EXISTS idx_events_origin ON road_events(data_origin);
CREATE INDEX IF NOT EXISTS idx_events_detected_at ON road_events(detected_at);
CREATE INDEX IF NOT EXISTS idx_telemetry_recorded_at ON telemetry_logs(recorded_at);
