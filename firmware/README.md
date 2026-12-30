# RoadEye ESP32 Firmware & Wiring Guide

## Hardware Wiring (Table 3.1 & Section 3.3)

| Module | Pin | ESP32 DevKit v1 Pin | Interface |
|--------|-----|---------------------|-----------|
| MPU6050 IMU | VCC | 3.3V | Power |
| MPU6050 IMU | GND | GND | Ground |
| MPU6050 IMU | SDA | GPIO 21 | I²C Data |
| MPU6050 IMU | SCL | GPIO 22 | I²C Clock |
| NEO-6M GPS | VCC | 3.3V / 5V (check module) | Power |
| NEO-6M GPS | GND | GND | Ground |
| NEO-6M GPS | TX | GPIO 16 (UART2 RX) | UART 9600 |
| NEO-6M GPS | RX | GPIO 17 (UART2 TX) | UART 9600 |
| Status LED | Anode | GPIO 2 (on-board) | Digital Out |

## Flashing Steps

1. Install **Arduino IDE 2.x** and add the **ESP32** board package.
2. Install libraries: `Adafruit MPU6050`, `Adafruit Unified Sensor`, `TinyGPSPlus`, `ArduinoJson`.
3. Open `firmware/roadeye_esp32/roadeye_esp32.ino`.
4. Update `WIFI_SSID`, `WIFI_PASSWORD`, `BACKEND_URL` (your laptop/server LAN IP), and `DEVICE_API_KEY`.
5. Select **DOIT ESP32 DEVKIT V1** and upload.

## Indoor Demonstration Note

When demonstrating indoors without satellite visibility, `ALLOW_FIXED_TEST_COORD` attaches a clearly labelled `coordinate_source: "fixed_test"` coordinate so the dashboard always distinguishes test coordinates from live outdoor GPS fixes.

## Calibration Warning

The default `THRESHOLD_DELTA_G = 0.85` is a starting value only. Recalibrate for your specific mounting orientation, chassis suspension, vehicle speed, and road/track surface. Speed bumps, braking, and loose mounting can produce false positives — always confirm candidate events in the RoadEye dashboard.
