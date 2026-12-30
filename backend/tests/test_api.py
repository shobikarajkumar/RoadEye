import os
import sys
import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import create_app
from app.config import TestingConfig
from app.models import db, RoadEvent


@pytest.fixture()
def client():
    app = create_app(TestingConfig)
    with app.test_client() as test_client:
        with app.app_context():
            yield test_client


def _login_token(client, email, password):
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200
    return resp.get_json()["token"]


def test_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.get_json()["status"] == "ok"


def test_seeded_analytics_and_events(client):
    analytics = client.get("/api/analytics/summary")
    assert analytics.status_code == 200
    kpis = analytics.get_json()["kpis"]
    assert kpis["total_events"] >= 10
    assert kpis["simulated_events"] == kpis["total_events"]

    events = client.get("/api/events?severity=High")
    assert events.status_code == 200
    for ev in events.get_json()["events"]:
        assert ev["severity"] == "High"


def test_register_login_and_review_event(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Test Inspector",
            "email": "inspector@test.in",
            "password": "StrongPassword123",
            "department": "QA Team",
        },
    )
    assert reg.status_code == 201
    token = reg.get_json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    events = client.get("/api/events?status=pending").get_json()["events"]
    assert len(events) > 0
    event_id = events[0]["id"]

    rev = client.patch(
        f"/api/events/{event_id}/review",
        headers=headers,
        json={"status": "verified", "review_notes": "Confirmed during pytest."},
    )
    assert rev.status_code == 200
    assert rev.get_json()["event"]["status"] == "verified"


def test_hardware_telemetry_ingestion_auth_and_event_creation(client):
    # Reject missing key
    bad = client.post("/api/telemetry/ingest", json={"accel_x": 0.1, "accel_y": 0.1, "accel_z": 2.9})
    assert bad.status_code == 401

    # Accept valid key and detect high-severity candidate pothole
    ok = client.post(
        "/api/telemetry/ingest",
        headers={"X-Device-Key": "test-device-key"},
        json={
            "device_uid": "ESP32-ROADEYE-01",
            "accel_x": 0.15,
            "accel_y": -0.2,
            "accel_z": 3.05,
            "gyro_x": 18.0,
            "gyro_y": -10.0,
            "gyro_z": 4.0,
            "gps_fix": True,
            "satellites": 7,
            "latitude": 11.0771,
            "longitude": 77.1431,
            "speed_kmh": 30.0,
        },
    )
    assert ok.status_code == 201
    data = ok.get_json()
    assert data["detection"]["is_candidate"] is True
    assert data["detection"]["severity"] == "High"
    assert data["event"]["data_origin"] == "hardware"
    assert data["event"]["coordinate_source"] == "live_gps"


def test_simulation_is_clearly_tagged(client):
    resp = client.post("/api/telemetry/simulate", json={"spike_type": "medium", "record_event": True})
    assert resp.status_code == 200
    payload = resp.get_json()
    assert payload["data_origin"] == "simulated"
    assert payload["event"]["data_origin"] == "simulated"
    assert payload["event"]["coordinate_source"] == "simulated"


def test_csv_export(client):
    resp = client.get("/api/events/export?format=csv")
    assert resp.status_code == 200
    assert "text/csv" in resp.content_type
    assert "Event Code" in resp.get_data(as_text=True)


def test_validation_honest_metrics_and_admin_access(client):
    val = client.get("/api/validation")
    assert val.status_code == 200
    assert val.get_json()["metrics"]["precision"] is None
    assert val.get_json()["metrics"]["labelled_count"] == 0

    reviewer_token = _login_token(client, "reviewer@roadeye.in", "RoadEyeDemo@2026")
    forbidden = client.get("/api/admin/overview", headers={"Authorization": f"Bearer {reviewer_token}"})
    assert forbidden.status_code == 403

    admin_token = _login_token(client, "admin@roadeye.in", "RoadEyeAdmin@2026")
    allowed = client.get("/api/admin/overview", headers={"Authorization": f"Bearer {admin_token}"})
    assert allowed.status_code == 200
    assert allowed.get_json()["stats"]["total_users"] >= 2
