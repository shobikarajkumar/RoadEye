/*
 * RoadEye — ESP32 + MPU6050 + NEO-6M GPS Firmware
 * ------------------------------------------------
 * Matches the system architecture from the RoadEye Project Report (Chapter 3):
 *   - Stage 1: MPU6050 6-axis IMU via I2C (SDA=GPIO21, SCL=GPIO22)
 *   - Stage 2: ESP32 filtering, baseline estimation & peak detection
 *   - Stage 3: NEO-6M GPS via UART2 (RX=GPIO16, TX=GPIO17)
 *   - Stage 4: HTTP POST telemetry & candidate events to Flask backend
 *
 * Required Arduino Libraries:
 *   - Adafruit MPU6050 (and Adafruit Unified Sensor)
 *   - TinyGPSPlus
 *   - ArduinoJson (v6/v7)
 *
 * Note: Always calibrate THRESHOLD_DELTA_G for your specific vehicle chassis,
 * mounting orientation, speed, and test surface before field evaluation.
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>
#include <TinyGPSPlus.h>
#include <ArduinoJson.h>

// -------------------- Configuration --------------------
const char* WIFI_SSID       = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD   = "YOUR_WIFI_PASSWORD";
const char* BACKEND_URL     = "http://192.168.1.100:5000/api/telemetry/ingest";
const char* DEVICE_API_KEY  = "roadeye-esp32-dev-key";
const char* DEVICE_UID      = "ESP32-ROADEYE-01";

// Fixed indoor test coordinate (ONLY used when GPS has no live fix)
const double FIXED_TEST_LAT = 11.0764;
const double FIXED_TEST_LNG = 77.1422;
const bool   ALLOW_FIXED_TEST_COORD = true;

// Detection & timing parameters
const float  GRAVITY_MS2        = 9.80665;
const float  THRESHOLD_DELTA_G  = 0.85;   // Deviation from moving baseline (g)
const float  BASELINE_ALPHA     = 0.05;   // Low-pass filter factor for baseline
const int    SAMPLE_INTERVAL_MS = 20;     // 50 Hz IMU sampling
const int    COOLDOWN_MS        = 1200;   // Debounce window between events
const int    STREAM_INTERVAL_MS = 500;    // Periodic live telemetry interval

// Pin definitions (ESP32 DevKit v1)
#define GPS_RX_PIN 16   // Connect to NEO-6M TX
#define GPS_TX_PIN 17   // Connect to NEO-6M RX
#define STATUS_LED 2    // On-board LED for event feedback

// -------------------- Globals --------------------
Adafruit_MPU6050 mpu;
TinyGPSPlus gps;
HardwareSerial gpsSerial(2);

float baselineZ = 1.0;
unsigned long lastSampleMs = 0;
unsigned long lastStreamMs = 0;
unsigned long lastEventMs  = 0;

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi");
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWi-Fi connected. IP: " + WiFi.localIP().toString());
  } else {
    Serial.println("\nWi-Fi offline — falling back to Serial JSON output.");
  }
}

void sendPayload(float ax, float ay, float az, float gx, float gy, float gz, bool candidateEvent) {
  bool hasFix = gps.location.isValid() && gps.location.age() < 5000;
  double lat = hasFix ? gps.location.lat() : (ALLOW_FIXED_TEST_COORD ? FIXED_TEST_LAT : 0.0);
  double lng = hasFix ? gps.location.lng() : (ALLOW_FIXED_TEST_COORD ? FIXED_TEST_LNG : 0.0);
  const char* coordSource = hasFix ? "live_gps" : (ALLOW_FIXED_TEST_COORD ? "fixed_test" : "unavailable");

  StaticJsonDocument<512> doc;
  doc["device_uid"]        = DEVICE_UID;
  doc["accel_x"]           = ax;
  doc["accel_y"]           = ay;
  doc["accel_z"]           = az;
  doc["gyro_x"]            = gx;
  doc["gyro_y"]            = gy;
  doc["gyro_z"]            = gz;
  doc["baseline_z"]        = baselineZ;
  doc["latitude"]          = lat;
  doc["longitude"]         = lng;
  doc["gps_fix"]           = hasFix;
  doc["satellites"]        = gps.satellites.isValid() ? gps.satellites.value() : 0;
  doc["speed_kmh"]         = gps.speed.isValid() ? gps.speed.kmph() : 0.0;
  doc["coordinate_source"] = coordSource;
  doc["data_origin"]       = "hardware";
  doc["candidate_event"]   = candidateEvent;

  String json;
  serializeJson(doc, json);

  // Always emit JSON on Serial so USB-serial backend bridge can read it too
  Serial.println(json);

  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(BACKEND_URL);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-Device-Key", DEVICE_API_KEY);
    int code = http.POST(json);
    if (code <= 0) {
      Serial.printf("[HTTP] POST failed: %s\n", http.errorToString(code).c_str());
    }
    http.end();
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(STATUS_LED, OUTPUT);
  digitalWrite(STATUS_LED, LOW);

  Wire.begin(21, 22);
  if (!mpu.begin()) {
    Serial.println("ERROR: MPU6050 not detected. Check I2C wiring (SDA=21, SCL=22).");
    while (1) { delay(500); }
  }
  mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
  mpu.setGyroRange(MPU6050_RANGE_500_DEG);
  mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);

  gpsSerial.begin(9600, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);
  connectWiFi();
  Serial.println("RoadEye ESP32 node ready.");
}

void loop() {
  // Continuously feed UART bytes into TinyGPS++
  while (gpsSerial.available() > 0) {
    gps.encode(gpsSerial.read());
  }

  unsigned long now = millis();
  if (now - lastSampleMs < SAMPLE_INTERVAL_MS) return;
  lastSampleMs = now;

  sensors_event_t a, g, temp;
  mpu.getEvent(&a, &g, &temp);

  float ax = a.acceleration.x / GRAVITY_MS2;
  float ay = a.acceleration.y / GRAVITY_MS2;
  float az = a.acceleration.z / GRAVITY_MS2;
  float gx = g.gyro.x * 57.2958; // rad/s -> deg/s
  float gy = g.gyro.y * 57.2958;
  float gz = g.gyro.z * 57.2958;

  // Moving baseline estimate (vertical axis)
  baselineZ = (1.0 - BASELINE_ALPHA) * baselineZ + BASELINE_ALPHA * az;
  float deltaZ = fabsf(az - baselineZ);

  bool isCandidate = (deltaZ >= THRESHOLD_DELTA_G) && (now - lastEventMs > COOLDOWN_MS);
  if (isCandidate) {
    lastEventMs = now;
    digitalWrite(STATUS_LED, HIGH);
    sendPayload(ax, ay, az, gx, gy, gz, true);
    digitalWrite(STATUS_LED, LOW);
  } else if (now - lastStreamMs >= STREAM_INTERVAL_MS) {
    lastStreamMs = now;
    sendPayload(ax, ay, az, gx, gy, gz, false);
  }
}
