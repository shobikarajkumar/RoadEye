# RoadEye — Intelligent Pothole Detection & Road Condition Mapping

<div align="center">

![RoadEye Banner](https://img.shields.io/badge/RoadEye-Smart%20Road%20Intelligence-0b162c?style=for-the-badge&logo=openstreetmap&logoColor=3b82f6)
![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Tailwind%20CSS-2563eb?style=for-the-badge&logo=react&logoColor=white)
![Flask](https://img.shields.io/badge/Backend-Python%20Flask-112240?style=for-the-badge&logo=flask&logoColor=white)
![ESP32](https://img.shields.io/badge/Hardware-ESP32%20%2B%20MPU6050%20%2B%20NEO--6M-059669?style=for-the-badge&logo=espressif&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-334155?style=for-the-badge)

**A modern, full-stack road-condition monitoring platform that detects candidate pothole events from vehicle-mounted IMU sensors, records GPS coordinates, and supports human-verified mapping, analytics, and reporting.**

*KPR Institute of Engineering and Technology (Autonomous), Arasur, Coimbatore — Anna University, Chennai (December 2026)*

</div>

---

## System Overview

RoadEye implements a clean **four-stage event processing pipeline**:

```text
┌───────────────────┐    ┌────────────────────┐    ┌────────────────────┐    ┌──────────────────────────┐
│  1. Road / IMU    │ -> │  2. ESP32 Node     │ -> │  3. NEO-6M GPS     │ -> │  4. RoadEye Dashboard    │
│  MPU6050 6-Axis   │    │  Baseline & Peak   │    │  Lat/Lng + UTC or  │    │  Map, Charts, Photos &   │
│  I²C (50 Hz)      │    │  Threshold Engine  │    │  Fixed Test Coord  │    │  Human Verification      │
└───────────────────┘    └────────────────────┘    └────────────────────┘    └──────────────────────────┘
```

### Scientific Honesty & Transparency

- **Provisional Severity:** Severity levels (`Low`, `Medium`, `High`) are derived from configurable vertical acceleration thresholds (`Δz`). They prioritize manual inspection and are **not** certified civil-engineering structural assessments.
- **Data Provenance:** Every record explicitly carries `data_origin` (`hardware`, `simulated`, or `manual`) and `coordinate_source` (`live_gps`, `fixed_test`, or `simulated`). Synthetic demo samples are prominently labelled `SIMULATED`.
- **No Unmeasured Accuracy Claims:** Precision and recall in the **Validation Lab** (Table A.1 / Appendix I) are computed *strictly* from manually labelled controlled test records entered by the team.

---

## Key Features

1. **Command Dashboard**
   - KPI cards for total road events, verified potholes, pending reports, false positives, and average peak acceleration.
   - Interactive Recharts analytics: 7-day trend area chart, provisional severity donut chart, and road-segment hotspot stacked bar chart.
   - Live mini-map preview and recent detection activity table.
2. **Interactive Road Map (Leaflet + OpenStreetMap)**
   - Color-coded severity markers (`Red` = High, `Amber` = Medium, `Blue` = Low, `Slate` = False Positive).
   - Rich popups with event code, origin badge, coordinates, peak acceleration, speed, and timestamp.
   - Real-time filtering by road/location search, severity, verification status, and data source.
3. **Live Sensor Monitoring & Demo Mode**
   - Displays ESP32 connection status, NEO-6M GPS fix status, satellites, live Z/X/Y acceleration waveform, and latest event.
   - Built-in **Simulated Demo Mode** with manual impulse injectors (`Normal`, `Low`, `Medium`, `High`, and `Speed Bump False-Positive Test`) until physical hardware is attached.
4. **Reports Management & Evidence Workflow**
   - Full search/filter table with manual event logging.
   - Detailed inspection modal showing 6-axis IMU readings, coordinates, human verification controls (`Verify Pothole` / `Mark False Positive` / `Reset Pending`), and road photograph upload.
   - One-click **CSV** and **JSON** report exports preserving data-provenance fields.
5. **Validation Lab (Report Appendix I)**
   - Editable Table A.1 controlled test sheet with automatic confusion matrix, precision, and recall computation once real observations are labelled.
6. **Hardware Architecture & ESP32 Firmware**
   - Complete Arduino firmware (`firmware/roadeye_esp32/roadeye_esp32.ino`) supporting Wi-Fi HTTP POST ingestion and USB-Serial JSON fallback.
7. **Authentication, Profile & Admin Console**
   - JWT authentication with registration, login, password update, and profile management.
   - Admin-only console for managing user roles and tuning ESP32 alert thresholds / sampling rates.

---

## Repository Structure

```text
RoadEye/
├── frontend/                     # React 18 + Vite + Tailwind CSS application
│   ├── public/                   # Static icons & web manifest
│   │   ├── favicon.svg
│   │   └── manifest.json
│   └── src/
│       ├── components/           # Reusable UI, layout, map & modal components
│       │   ├── common/           # Badges, StatCard, DemoDisclaimerBanner
│       │   ├── layout/           # Responsive dark-navy Sidebar & Topbar shell
│       │   ├── map/              # Leaflet OpenStreetMap visualization
│       │   └── reports/          # Event inspection, review & photo upload modal
│       ├── context/              # AuthContext (JWT session state)
│       ├── pages/                # Dashboard, Map, Live, Reports, Validation, Hardware, Admin, Profile, Auth
│       └── services/             # Axios API client & REST service modules
├── backend/                      # Python Flask REST API
│   ├── app/
│   │   ├── routes/               # auth, events, telemetry, analytics, validation, admin blueprints
│   │   ├── config.py             # Environment-driven configuration
│   │   ├── models.py             # SQLAlchemy database models
│   │   ├── auth.py               # JWT auth & RBAC decorators
│   │   ├── detector.py           # Modular IMU threshold & severity engine
│   │   ├── hardware.py           # ESP32 connectivity & pyserial discovery adapter
│   │   └── seed.py               # Clearly labelled Coimbatore/KPRIET demo dataset
│   ├── tests/
│   │   └── test_api.py           # Automated pytest suite
│   ├── uploads/                  # Uploaded road evidence photos (gitignored)
│   ├── requirements.txt
│   └── run.py
├── database/                     # Database schemas & migration guides
│   ├── schema.sql                # SQLite / PostgreSQL schema
│   ├── mongodb_indexes.js        # Optional MongoDB geospatial schema & indexes
│   ├── firebase.rules.json       # Optional Firebase Realtime DB rules
│   └── README.md
├── firmware/                     # Modular ESP32 Arduino firmware
│   ├── roadeye_esp32/roadeye_esp32.ino
│   └── README.md
├── docs/
│   └── PROJECT_OVERVIEW.md       # Project metadata & report alignment
├── .github/workflows/ci.yml      # GitHub Actions CI (pytest + Vite build)
├── .env.example
├── .gitignore
├── package.json                  # Root convenience scripts
├── requirements.txt              # Root Python dependency pointer
└── README.md
```

---

## Quick Start (Local Development)

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**

### 1. Clone the Repository
```bash
git clone https://github.com/shobikarajkumar/RoadEye.git
cd RoadEye
```

### 2. Start the Flask Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
python run.py
```
The API starts at `http://127.0.0.1:5000` and automatically initializes SQLite with clearly labelled Coimbatore/KPRIET demonstration data.

### 3. Start the React Frontend
Open a second terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## Demo Evaluation Accounts

| Role | Email | Password | Capabilities |
|------|-------|----------|--------------|
| **Admin** | `admin@roadeye.in` | `RoadEyeAdmin@2026` | Full access, user roles, device threshold tuning, delete events |
| **Reviewer** | `reviewer@roadeye.in` | `RoadEyeDemo@2026` | Verify events, mark false positives, upload photos, edit validation sheet |

*(Change default secrets and passwords before any public deployment.)*

---

## Hardware Integration (ESP32 + MPU6050 + NEO-6M)

| Module | Pin | ESP32 DevKit v1 | Interface |
|--------|-----|-----------------|-----------|
| MPU6050 IMU | SDA / SCL | GPIO 21 / GPIO 22 | I²C |
| NEO-6M GPS | TX / RX | GPIO 16 / GPIO 17 | UART2 (9600) |
| Status LED | Anode | GPIO 2 | Digital Output |

Flash `firmware/roadeye_esp32/roadeye_esp32.ino` with your Wi-Fi credentials and server IP. It sends JSON telemetry to:
```http
POST /api/telemetry/ingest
Header: X-Device-Key: roadeye-esp32-dev-key
```
See [`firmware/README.md`](firmware/README.md) for wiring and calibration guidance.

---

## Running Automated Tests

```bash
cd backend
pytest tests -v
```

---

## Project Team

**Department of Chemical Engineering — KPR Institute of Engineering and Technology (Autonomous), Coimbatore**

- **Shobika R** (`26CH045`)
- **Sanjana CM** (`26CH137`)
- **Sabarish Manikandan S** (`26MI042`)
- **Dhanvanth S R** (`26MI009`)
- **Sarvesh S** (`26AD144`)
- **Supervisor:** Dr. R. Jagadeeswari, Assistant Professor
- **Head of Department:** Dr. M. S. Karthikeyan

---

## License

Released under the [MIT License](LICENSE).
