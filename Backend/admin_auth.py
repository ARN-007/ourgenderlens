
import os
import hmac
from functools import wraps

from flask import (
    Blueprint,
    request,
    jsonify,
    session
)


admin_auth_bp = Blueprint(
    "admin_auth",
    __name__
)


def get_admin_credentials():
    username = os.getenv("ADMIN_USERNAME")
    password = os.getenv("ADMIN_PASSWORD")

    if not username or not password:
        raise RuntimeError(
            "ADMIN_USERNAME and ADMIN_PASSWORD "
            "must be configured in environment variables."
        )

    return username, password


def admin_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        if not session.get("ogl_admin_authenticated"):
            return jsonify({
                "success": False,
                "error": "Admin login required."
            }), 401

        return function(*args, **kwargs)

    return wrapper


@admin_auth_bp.post("/admin/login")
def admin_login():
    try:
        expected_username, expected_password = (
            get_admin_credentials()
        )
    except RuntimeError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500

    data = request.get_json(silent=True) or {}

    username = str(data.get("username", ""))
    password = str(data.get("password", ""))

    username_matches = hmac.compare_digest(
        username,
        expected_username
    )

    password_matches = hmac.compare_digest(
        password,
        expected_password
    )

    if not username_matches or not password_matches:
        return jsonify({
            "success": False,
            "error": "Invalid username or password."
        }), 401

    session.clear()
    session["ogl_admin_authenticated"] = True

    return jsonify({
        "success": True,
        "message": "Admin login successful."
    }), 200


@admin_auth_bp.post("/admin/logout")
def admin_logout():
    session.clear()

    return jsonify({
        "success": True,
        "message": "Logged out successfully."
    }), 200


@admin_auth_bp.get("/admin/session")
def admin_session():
    return jsonify({
        "authenticated": bool(
            session.get("ogl_admin_authenticated")
        )
    }), 200
