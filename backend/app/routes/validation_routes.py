from flask import Blueprint, request, jsonify
from ..models import db, ValidationRecord
from ..auth import jwt_required

validation_bp = Blueprint("validation", __name__)


def _compute_metrics(records):
    """
    Compute precision and recall ONLY from manually labelled validation rows.
    Honest to Report Section 2.4: returns None with explanation when no labelled data exists.
    """
    labelled = [
        r for r in records
        if r.ground_truth_label in {"pothole", "non_pothole"}
        and r.system_predicted in {"alert", "no_alert"}
    ]
    if not labelled:
        return {
            "labelled_count": 0,
            "tp": 0, "fp": 0, "fn": 0, "tn": 0,
            "precision": None,
            "recall": None,
            "note": "No manually labelled test records yet. Add controlled field/track observations to compute precision & recall.",
        }

    tp = sum(1 for r in labelled if r.ground_truth_label == "pothole" and r.system_predicted == "alert")
    fp = sum(1 for r in labelled if r.ground_truth_label == "non_pothole" and r.system_predicted == "alert")
    fn = sum(1 for r in labelled if r.ground_truth_label == "pothole" and r.system_predicted == "no_alert")
    tn = sum(1 for r in labelled if r.ground_truth_label == "non_pothole" and r.system_predicted == "no_alert")

    precision = round((tp / (tp + fp)) * 100, 1) if (tp + fp) > 0 else None
    recall = round((tp / (tp + fn)) * 100, 1) if (tp + fn) > 0 else None

    return {
        "labelled_count": len(labelled),
        "tp": tp, "fp": fp, "fn": fn, "tn": tn,
        "precision": precision,
        "recall": recall,
        "note": "Computed strictly from the labelled validation rows below.",
    }


@validation_bp.route("", methods=["GET"])
def list_validation_records():
    records = ValidationRecord.query.order_by(ValidationRecord.id.asc()).all()
    return jsonify({
        "records": [r.to_dict() for r in records],
        "metrics": _compute_metrics(records),
    })


@validation_bp.route("", methods=["POST"])
@jwt_required
def create_validation_record():
    data = request.get_json(silent=True) or {}
    count = ValidationRecord.query.count() + 1
    test_no = (data.get("test_no") or f"VAL-{count:02d}").strip()
    if ValidationRecord.query.filter_by(test_no=test_no).first():
        test_no = f"VAL-{count:02d}-{len(test_no)}"

    peak_raw = data.get("peak_accel_g")
    peak_val = None
    if peak_raw not in (None, ""):
        try:
            peak_val = float(peak_raw)
        except ValueError:
            return jsonify({"error": "peak_accel_g must be a number."}), 400

    record = ValidationRecord(
        test_no=test_no,
        surface_event=(data.get("surface_event") or "To be entered").strip()[:160],
        ground_truth_label=data.get("ground_truth_label", "pending")
        if data.get("ground_truth_label") in {"pothole", "non_pothole", "pending"} else "pending",
        system_predicted=data.get("system_predicted", "pending")
        if data.get("system_predicted") in {"alert", "no_alert", "pending"} else "pending",
        sensor_response=(data.get("sensor_response") or "To be measured").strip()[:160],
        peak_accel_g=peak_val,
        gps_test_location=(data.get("gps_test_location") or "To be recorded").strip()[:200],
        review_status=(data.get("review_status") or "Pending").strip()[:32],
        data_origin=data.get("data_origin", "manual")
        if data.get("data_origin") in {"hardware", "simulated", "manual"} else "manual",
        notes=(data.get("notes") or "").strip(),
    )
    db.session.add(record)
    db.session.commit()
    return jsonify({"record": record.to_dict()}), 201


@validation_bp.route("/<int:record_id>", methods=["PUT"])
@jwt_required
def update_validation_record(record_id: int):
    record = db.session.get(ValidationRecord, record_id)
    if not record:
        return jsonify({"error": "Validation record not found."}), 404

    data = request.get_json(silent=True) or {}
    if "surface_event" in data:
        record.surface_event = (data["surface_event"] or "").strip()[:160]
    if data.get("ground_truth_label") in {"pothole", "non_pothole", "pending"}:
        record.ground_truth_label = data["ground_truth_label"]
    if data.get("system_predicted") in {"alert", "no_alert", "pending"}:
        record.system_predicted = data["system_predicted"]
    if "sensor_response" in data:
        record.sensor_response = (data["sensor_response"] or "").strip()[:160]
    if "peak_accel_g" in data:
        raw = data["peak_accel_g"]
        record.peak_accel_g = float(raw) if raw not in (None, "") else None
    if "gps_test_location" in data:
        record.gps_test_location = (data["gps_test_location"] or "").strip()[:200]
    if "review_status" in data:
        record.review_status = (data["review_status"] or "Pending").strip()[:32]
    if "notes" in data:
        record.notes = (data["notes"] or "").strip()

    db.session.commit()
    return jsonify({"record": record.to_dict()})
