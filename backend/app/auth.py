from functools import wraps
from datetime import datetime, timezone
import jwt
from flask import current_app, request, jsonify, g
from .models import User, db


def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "role": user.role,
        "iat": now,
        "exp": now + current_app.config["JWT_ACCESS_EXPIRES"],
    }
    return jwt.encode(payload, current_app.config["JWT_SECRET_KEY"], algorithm="HS256")


def decode_token(token: str):
    return jwt.decode(token, current_app.config["JWT_SECRET_KEY"], algorithms=["HS256"])


def get_token_from_request():
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header.split(" ", 1)[1].strip()
    return None


def jwt_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = get_token_from_request()
        if not token:
            return jsonify({"error": "Authentication required. Please sign in."}), 401
        try:
            payload = decode_token(token)
            user_id = int(payload.get("sub"))
        except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, ValueError, TypeError):
            return jsonify({"error": "Invalid or expired session token."}), 401

        user = db.session.get(User, user_id)
        if not user:
            return jsonify({"error": "Account not found."}), 401

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def admin_required(fn):
    @wraps(fn)
    @jwt_required
    def wrapper(*args, **kwargs):
        if g.current_user.role != "admin":
            return jsonify({"error": "Administrator privileges required."}), 403
        return fn(*args, **kwargs)

    return wrapper


def optional_jwt(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        g.current_user = None
        token = get_token_from_request()
        if token:
            try:
                payload = decode_token(token)
                g.current_user = db.session.get(User, int(payload.get("sub")))
            except Exception:
                g.current_user = None
        return fn(*args, **kwargs)

    return wrapper
