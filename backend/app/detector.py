"""
Modular Pothole Event Detection Engine
--------------------------------------
Implements the motion-based candidate-event detection logic described in
RoadEye Project Report Section 3.4:
  - Steady-rate vertical acceleration sampling & baseline estimation
  - Threshold comparison against deviation |az - baseline_z|
  - Provisional severity assignment (Low / Medium / High)
  - Heuristic confidence scoring (NOT a validated accuracy claim)
  - Explicit caveat that human review is required to filter speed bumps,
    braking, turning, and loose mounting artifacts.
"""

import math
from dataclasses import dataclass
from typing import Optional


@dataclass
class DetectionResult:
    is_candidate: bool
    magnitude_g: float
    delta_z_g: float
    peak_accel_g: float
    severity: Optional[str]
    confidence: float
    suggested_type: str
    reason: str


class PotholeDetector:
    """Stateless-friendly detector with configurable calibration thresholds."""

    def __init__(
        self,
        threshold_low: float = 0.55,
        threshold_medium: float = 1.05,
        threshold_high: float = 1.65,
        baseline_alpha: float = 0.08,
    ):
        self.threshold_low = threshold_low
        self.threshold_medium = threshold_medium
        self.threshold_high = threshold_high
        self.baseline_alpha = baseline_alpha

    def update_baseline(self, current_baseline: float, az: float) -> float:
        return (1.0 - self.baseline_alpha) * current_baseline + self.baseline_alpha * az

    def evaluate(
        self,
        ax: float,
        ay: float,
        az: float,
        gx: float = 0.0,
        gy: float = 0.0,
        gz: float = 0.0,
        baseline_z: float = 1.0,
        speed_kmh: float = 25.0,
        force_candidate: bool = False,
    ) -> DetectionResult:
        magnitude = math.sqrt(ax * ax + ay * ay + az * az)
        delta_z = abs(az - baseline_z)
        peak_accel = max(abs(az), magnitude)
        gyro_norm = math.sqrt(gx * gx + gy * gy + gz * gz)

        # Heuristic event type hint to help human reviewers triage false positives
        if abs(ax) > delta_z * 1.15 and abs(ax) > 0.7:
            suggested_type = "braking"
        elif gyro_norm > 65.0 and delta_z < self.threshold_medium:
            suggested_type = "speed_bump"
        elif delta_z >= self.threshold_low:
            suggested_type = "candidate_pothole"
        else:
            suggested_type = "normal"

        is_candidate = force_candidate or delta_z >= self.threshold_low

        if not is_candidate:
            return DetectionResult(
                is_candidate=False,
                magnitude_g=round(magnitude, 3),
                delta_z_g=round(delta_z, 3),
                peak_accel_g=round(peak_accel, 3),
                severity=None,
                confidence=0.0,
                suggested_type="normal",
                reason="Within normal vertical baseline variation.",
            )

        # Provisional severity band (must NOT be interpreted as structural certification)
        if delta_z >= self.threshold_high or peak_accel >= 2.75:
            severity = "High"
            base_conf = 0.78
        elif delta_z >= self.threshold_medium or peak_accel >= 2.05:
            severity = "Medium"
            base_conf = 0.64
        else:
            severity = "Low"
            base_conf = 0.48

        # Small heuristic adjustment for rotational stability & speed context
        gyro_penalty = min(0.18, gyro_norm / 400.0)
        speed_bonus = 0.06 if 10.0 <= speed_kmh <= 65.0 else -0.05
        confidence = max(0.25, min(0.92, base_conf - gyro_penalty + speed_bonus))

        reason = (
            f"Vertical deviation Δz={delta_z:.2f}g (peak {peak_accel:.2f}g) "
            f"exceeded provisional {severity} threshold. Pending human verification."
        )
        return DetectionResult(
            is_candidate=True,
            magnitude_g=round(magnitude, 3),
            delta_z_g=round(delta_z, 3),
            peak_accel_g=round(peak_accel, 3),
            severity=severity,
            confidence=round(confidence, 2),
            suggested_type=suggested_type if suggested_type != "normal" else "candidate_pothole",
            reason=reason,
        )


default_detector = PotholeDetector()
