# RoadEye — Architecture & Project Report Alignment

## Project Metadata

- **Title:** RoadEye – Intelligent Pothole Detection and Road Condition Mapping
- **Institution:** KPR Institute of Engineering and Technology (Autonomous), Arasur, Coimbatore 641 407
- **Affiliated University:** Anna University, Chennai 600 025
- **Department:** B.Tech Chemical Engineering (December 2026)
- **Team:** Shobika R (26CH045), Sanjana CM (26CH137), Sabarish Manikandan S (26MI042), Dhanvanth S R (26MI009), Sarvesh S (26AD144)
- **Supervisor:** Dr. R. Jagadeeswari, Assistant Professor
- **Head of Department:** Dr. M. S. Karthikeyan

## Four-Stage Event Processing Pipeline

1. **Sense (Road Surface / IMU):** MPU6050 captures 3-axis linear acceleration (`ax`, `ay`, `az`) and 3-axis angular velocity (`gx`, `gy`, `gz`).
2. **Analyse (ESP32 Controller & Backend Detector):** Smooths vertical signal, tracks a moving baseline, calculates deviation `delta_z`, applies a debounce cooldown, and classifies candidate impact events with **provisional** `Low` / `Medium` / `High` severity.
3. **Locate (NEO-6M GPS / Test Coordinate):** Attaches outdoor latitude/longitude and timestamp, or labels indoor demo events explicitly as `fixed_test` / `simulated`.
4. **Report & Validate (Web Dashboard):** Displays map pins, analytics, live telemetry, photo evidence, CSV/JSON export, and human review workflow (`pending` → `verified` / `false_positive`) plus Appendix I validation records.

## Important Scientific Honesty Notes

- Provisional severity is derived from configurable acceleration thresholds — it is **not** a certified civil-engineering structural assessment.
- Simulated demo data is explicitly labelled (`SIMULATED` / `DEMO DATA`) across the UI, database, API responses, and exported reports.
- Precision and recall are computed **only** from manually labelled validation records entered by the team — no unmeasured accuracy claim is made.
