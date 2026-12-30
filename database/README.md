# RoadEye Database Layer

By default, RoadEye runs out-of-the-box with **SQLite** via SQLAlchemy (`backend/instance/roadeye.db`), requiring zero external database setup during college project evaluations or local demos.

## Included Files

| File | Purpose |
|------|---------|
| `schema.sql` | Normalized relational schema (SQLite / PostgreSQL compatible) |
| `mongodb_indexes.js` | Optional MongoDB JSON Schema validation & `2dsphere` geospatial index |
| `firebase.rules.json` | Optional Firebase Realtime Database security rules |

## Switching to PostgreSQL

Set `DATABASE_URL` in `backend/.env`:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/roadeye
```
Install `psycopg2-binary` and restart `python backend/run.py` — SQLAlchemy creates tables automatically.

## Switching to MongoDB or Firebase

The backend isolates persistence inside `backend/app/models.py` and `backend/app/routes/`. To migrate to MongoDB (`pymongo`) or Firebase (`firebase-admin`), set `MONGODB_URI` or `FIREBASE_CREDENTIALS_PATH` in `backend/.env` and apply `mongodb_indexes.js` or `firebase.rules.json` respectively.

## Data Provenance Fields

Every record explicitly records its provenance so simulated demo data can **never** be mistaken for real hardware measurements:
- `data_origin`: `"hardware"` | `"simulated"` | `"manual"`
- `coordinate_source`: `"live_gps"` | `"fixed_test"` | `"simulated"`
