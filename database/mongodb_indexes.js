// =============================================================================
// RoadEye Optional MongoDB Schema & Index Setup
// Run with: mongosh "$MONGODB_URI" database/mongodb_indexes.js
// =============================================================================

db.createCollection("road_events", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["event_code", "latitude", "longitude", "severity", "status", "data_origin", "detected_at"],
      properties: {
        event_code: { bsonType: "string" },
        severity: { enum: ["Low", "Medium", "High"] },
        status: { enum: ["pending", "verified", "false_positive"] },
        data_origin: { enum: ["hardware", "simulated", "manual"] },
        coordinate_source: { enum: ["live_gps", "fixed_test", "simulated"] },
        peak_accel_g: { bsonType: "double" },
        location: {
          bsonType: "object",
          required: ["type", "coordinates"],
          properties: {
            type: { enum: ["Point"] },
            coordinates: { bsonType: "array", minItems: 2, maxItems: 2 } // [lng, lat]
          }
        }
      }
    }
  }
});

db.road_events.createIndex({ event_code: 1 }, { unique: true });
db.road_events.createIndex({ location: "2dsphere" });
db.road_events.createIndex({ status: 1, severity: 1, detected_at: -1 });
db.users.createIndex({ email: 1 }, { unique: true });
db.devices.createIndex({ device_uid: 1 }, { unique: true });
db.telemetry_logs.createIndex({ device_uid: 1, recorded_at: -1 });
print("RoadEye MongoDB indexes configured.");
