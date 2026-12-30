from datetime import datetime, timezone
from flask import Blueprint, request, jsonify, g
from ..models import db, User
from ..auth import create_access_token, jwt_required

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    department = (data.get("department") or "Field Inspection Team").strip()
    phone = (data.get("phone") or "").strip()

    if len(name) < 2:
        return jsonify({"error": "Name must be at least 2 characters."}), 400
    if "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"error": "Please provide a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(
        name=name,
        email=email,
        role="reviewer",
        department=department,
        phone=phone,
        last_login_at=datetime.now(timezone.utc),
    )
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401

    user.last_login_at = datetime.now(timezone.utc)
    db.session.commit()

    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()})


@auth_bp.route("/me", methods=["GET"])
@jwt_required
def get_me():
    return jsonify({"user": g.current_user.to_dict()})


@auth_bp.route("/profile", methods=["PUT"])
@jwt_required
def update_profile():
    data = request.get_json(silent=True) or {}
    user = g.current_user

    if "name" in data:
        name = (data.get("name") or "").strip()
        if len(name) < 2:
            return jsonify({"error": "Name must be at least 2 characters."}), 400
        user.name = name
    if "department" in data:
        user.department = (data.get("department") or "").strip()[:120]
    if "phone" in data:
        user.phone = (data.get("phone") or "").strip()[:40]

    new_password = data.get("new_password") or ""
    if new_password:
        current_password = data.get("current_password") or ""
        if not user.check_password(current_password):
            return jsonify({"error": "Current password is incorrect."}), 400
        if len(new_password) < 6:
            return jsonify({"error": "New password must be at least 6 characters."}), 400
        user.set_password(new_password)

    db.session.commit()
    return jsonify({"user": user.to_dict(), "message": "Profile updated successfully."})
