import os
from flask import Flask, jsonify
from flask_cors import CORS
from .config import Config
from .models import db
from .seed import seed_initial_data


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    os.makedirs(os.path.join(app.root_path, "..", "instance"), exist_ok=True)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"] + ["*"]}},
        supports_credentials=False,
    )
    db.init_app(app)

    # Register modular API blueprints
    from .routes.auth_routes import auth_bp
    from .routes.event_routes import event_bp
    from .routes.telemetry_routes import telemetry_bp
    from .routes.analytics_routes import analytics_bp
    from .routes.validation_routes import validation_bp
    from .routes.admin_routes import admin_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(event_bp, url_prefix="/api/events")
    app.register_blueprint(telemetry_bp, url_prefix="/api/telemetry")
    app.register_blueprint(analytics_bp, url_prefix="/api/analytics")
    app.register_blueprint(validation_bp, url_prefix="/api/validation")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({
            "status": "ok",
            "service": "RoadEye API",
            "version": "1.0.0",
            "hardware_note": "ESP32 HTTP/Serial ingestion ready. Demo data is explicitly tagged.",
        })

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Requested resource not found."}), 404

    @app.errorhandler(413)
    def too_large(_err):
        return jsonify({"error": "Uploaded file exceeds maximum allowed size."}), 413

    @app.errorhandler(500)
    def internal_error(_err):
        db.session.rollback()
        return jsonify({"error": "An unexpected server error occurred."}), 500

    with app.app_context():
        db.create_all()
        seed_initial_data()

    return app
