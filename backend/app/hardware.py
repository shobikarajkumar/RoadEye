"""
Modular Hardware Connectivity Adapter (ESP32 + MPU6050 + NEO-6M)
------------------------------------------------------------------
Provides clean abstractions for:
  1. HTTP ingestion from ESP32 over Wi-Fi (`POST /api/telemetry/ingest`)
  2. Optional USB-Serial bridge status discovery (`pyserial`)
  3. Safe status reporting that NEVER fabricates live hardware connectivity
"""

import os
from datetime import datetime, timezone

try:
    import serial
    import serial.tools.list_ports
    SERIAL_AVAILABLE = True
except ImportError:
    SERIAL_AVAILABLE = False


def list_serial_ports():
    """Return available USB/COM serial ports for ESP32 bench testing."""
    if not SERIAL_AVAILABLE:
        return []
    try:
        return [
            {
                "device": port.device,
                "description": port.description,
                "manufacturer": port.manufacturer or "Unknown",
            }
            for port in serial.tools.list_ports.comports()
        ]
    except Exception:
        return []


def compute_device_health(device):
    """Determine true online state based on last heartbeat age (< 15s)."""
    now = datetime.now(timezone.utc)
    seconds_since_seen = None
    live_online = False

    if device and device.last_seen_at:
        last_seen = device.last_seen_at
        if last_seen.tzinfo is None:
            last_seen = last_seen.replace(tzinfo=timezone.utc)
        seconds_since_seen = round((now - last_seen).total_seconds(), 1)
        live_online = (
            device.connection_mode in ("live_http", "live_serial")
            and seconds_since_seen <= 15.0
        )

    return {
        "serial_library_available": SERIAL_AVAILABLE,
        "configured_serial_port": os.getenv("SERIAL_PORT", "") or None,
        "available_ports": list_serial_ports(),
        "seconds_since_seen": seconds_since_seen,
        "is_actively_streaming": live_online,
        "mode_label": (
            "LIVE HARDWARE"
            if live_online
            else "STANDBY — SIMULATED DEMO AVAILABLE"
        ),
    }
