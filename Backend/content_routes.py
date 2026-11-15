
import os
import uuid
from urllib.parse import urlparse

from flask import Blueprint, jsonify, request
from werkzeug.utils import secure_filename

from admin_auth import admin_required


content_bp = Blueprint("content_api", __name__)

BUCKET = "website-content"
SIGNED_URL_EXPIRY = 3600

MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10 MB

ALLOWED_IMAGE_EXTENSIONS = {
    "jpg",
    "jpeg",
    "png",
    "webp",
    "gif"
}

# Only these tables and columns may be written by this API.
CONTENT_CONFIG = {
    "team_members": {
        "required": ["name", "designation"],
        "fields": {
            "name",
            "designation",
            "bio",
            "image_url",
            "profile_link"
        },
        "image_field": "image_url",
        "ordered": False
    },
    "events": {
        "required": ["title"],
        "fields": {
            "title",
            "description",
            "event_date",
            "location",
            "event_link",
            "image_url",
            "display_order",
            "status"
        },
        "image_field": "image_url",
        "ordered": True
    },
    "collaborations": {
        "required": ["organisation_name"],
        "fields": {
            "organisation_name",
            "description",
            "website_url",
            "contact_email",
            "image_url",
            "display_order",
            "status"
        },
        "image_field": "image_url",
        "ordered": True
    }
}


# =========================================================
# IMAGE HELPERS
# =========================================================

def is_external_url(value):
    if not isinstance(value, str):
        return False

    parsed = urlparse(value)

    return (
        parsed.scheme in ("http", "https")
        and bool(parsed.netloc)
    )


def make_image_url(supabase, image_path):
    if not image_path:
        return None

    # Preserve existing external image URLs.
    if is_external_url(image_path):
        return image_path

    try:
        result = (
            supabase.storage
            .from_(BUCKET)
            .create_signed_url(
                image_path,
                SIGNED_URL_EXPIRY
            )
        )

        if isinstance(result, dict):
            return (
                result.get("signedURL")
                or result.get("signedUrl")
                or result.get("signed_url")
            )

        return None

    except Exception as error:
        print("IMAGE URL ERROR:", error)
        return None


def delete_stored_image(supabase, image_path):
    """Best-effort removal of an image from our storage bucket."""

    if not image_path or is_external_url(image_path):
        return

    try:
        supabase.storage.from_(BUCKET).remove([image_path])

    except Exception as error:
        print("IMAGE DELETE ERROR:", error)


def add_image_access_url(supabase, record):
    """Add a temporary image URL without replacing image_url."""

    record["image_access_url"] = make_image_url(
        supabase,
        record.get("image_url")
    )

    return record


# =========================================================
# VALIDATION HELPERS
# =========================================================

def get_json_body():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return None

    return data


def filter_fields(table_name, data):
    config = CONTENT_CONFIG[table_name]

    return {
        key: value
        for key, value in data.items()
        if key in config["fields"]
    }


def validate_required_fields(table_name, data, creating=False):
    config = CONTENT_CONFIG[table_name]

    if creating:
        for field in config["required"]:
            value = data.get(field)

            if value is None or (
                isinstance(value, str) and not value.strip()
            ):
                return f"{field} is required"

    # Do not allow blank required fields during updates.
    for field in config["required"]:
        if field in data:
            value = data[field]

            if value is None or (
                isinstance(value, str) and not value.strip()
            ):
                return f"{field} cannot be blank"

    return None


def get_image_extension(filename):
    safe_name = secure_filename(filename or "")

    if not safe_name or "." not in safe_name:
        return None

    extension = safe_name.rsplit(".", 1)[1].lower()

    if extension not in ALLOWED_IMAGE_EXTENSIONS:
        return None

    return extension


# =========================================================
# PUBLIC GET ENDPOINTS
# =========================================================

def get_public_content(supabase, table_name):
    if table_name not in CONTENT_CONFIG:
        return jsonify({
            "error": "Invalid content table"
        }), 400

    try:
        query = (
            supabase.table(table_name)
            .select("*")
        )

        config = CONTENT_CONFIG[table_name]

        if config["ordered"]:
            query = (
                query
                .eq("status", "published")
                .order("display_order")
            )

        result = query.execute()
        records = result.data or []

        for record in records:
            add_image_access_url(supabase, record)

        return jsonify(records), 200

    except Exception as error:
        print(
            f"GET {table_name.upper()} ERROR:",
            error
        )

        return jsonify({
            "error": "Failed to load website content"
        }), 500


# =========================================================
# ADMIN CREATE / UPDATE / DELETE HELPERS
# =========================================================

def create_content(supabase, table_name):
    data = get_json_body()

    if data is None:
        return jsonify({
            "error": "A JSON request body is required"
        }), 400

    validation_error = validate_required_fields(
        table_name,
        data,
        creating=True
    )

    if validation_error:
        return jsonify({
            "error": validation_error
        }), 400

    record_data = filter_fields(table_name, data)

    # Team members have no status or display_order columns.
    # Events and collaborations default to published.
    if CONTENT_CONFIG[table_name]["ordered"]:
        record_data.setdefault("status", "published")
        record_data.setdefault("display_order", 0)

    try:
        result = (
            supabase.table(table_name)
            .insert(record_data)
            .execute()
        )

        if not result.data:
            return jsonify({
                "error": "Content was not created"
            }), 500

        record = result.data[0]
        add_image_access_url(supabase, record)

        return jsonify({
            "success": True,
            "message": "Content created successfully",
            "record": record
        }), 201

    except Exception as error:
        print(
            f"CREATE {table_name.upper()} ERROR:",
            error
        )

        return jsonify({
            "error": "Failed to create content"
        }), 500


def update_content(supabase, table_name, record_id):
    data = get_json_body()

    if data is None:
        return jsonify({
            "error": "A JSON request body is required"
        }), 400

    validation_error = validate_required_fields(
        table_name,
        data,
        creating=False
    )

    if validation_error:
        return jsonify({
            "error": validation_error
        }), 400

    update_data = filter_fields(table_name, data)

    if not update_data:
        return jsonify({
            "error": "No valid fields provided for update"
        }), 400

    try:
        result = (
            supabase.table(table_name)
            .update(update_data)
            .eq("id", record_id)
            .execute()
        )

        if not result.data:
            return jsonify({
                "error": "Content not found"
            }), 404

        record = result.data[0]
        add_image_access_url(supabase, record)

        return jsonify({
            "success": True,
            "message": "Content updated successfully",
            "record": record
        }), 200

    except Exception as error:
        print(
            f"UPDATE {table_name.upper()} ERROR:",
            error
        )

        return jsonify({
            "error": "Failed to update content"
        }), 500


def delete_content(supabase, table_name, record_id):
    try:
        existing_result = (
            supabase.table(table_name)
            .select("*")
            .eq("id", record_id)
            .execute()
        )

        records = existing_result.data or []

        if not records:
            return jsonify({
                "error": "Content not found"
            }), 404

        record = records[0]
        image_path = record.get("image_url")

        (
            supabase.table(table_name)
            .delete()
            .eq("id", record_id)
            .execute()
        )

        # Remove a stored image only after the database
        # deletion request succeeds. External URLs are untouched.
        delete_stored_image(supabase, image_path)

        return jsonify({
            "success": True,
            "message": "Content deleted successfully"
        }), 200

    except Exception as error:
        print(
            f"DELETE {table_name.upper()} ERROR:",
            error
        )

        return jsonify({
            "error": "Failed to delete content"
        }), 500


# =========================================================
# REGISTER ROUTES
# =========================================================

def register_content_routes(supabase):

    # -----------------------------------------------------
    # PUBLIC READ ROUTES
    # -----------------------------------------------------

    @content_bp.get("/team")
    def get_team():
        return get_public_content(
            supabase,
            "team_members"
        )

    @content_bp.get("/events")
    def get_events():
        return get_public_content(
            supabase,
            "events"
        )

    @content_bp.get("/collaborations")
    def get_collaborations():
        return get_public_content(
            supabase,
            "collaborations"
        )

    # -----------------------------------------------------
    # ADMIN IMAGE UPLOAD
    # POST /api/content/upload
    # Form field: file
    # Form field: content_type
    # -----------------------------------------------------

    @content_bp.post("/content/upload")
    @admin_required
    def upload_content_image():
        if "file" not in request.files:
            return jsonify({
                "error": "No image file provided"
            }), 400

        file = request.files["file"]

        if not file or not file.filename:
            return jsonify({
                "error": "A filename is required"
            }), 400

        content_type = request.form.get(
            "content_type",
            ""
        ).strip().lower()

        if content_type not in CONTENT_CONFIG:
            return jsonify({
                "error": (
                    "content_type must be team_members, "
                    "events, or collaborations"
                )
            }), 400

        extension = get_image_extension(file.filename)

        if not extension:
            return jsonify({
                "error": (
                    "Unsupported image format. "
                    "Use JPG, JPEG, PNG, WEBP, or GIF."
                )
            }), 400

        try:
            image_data = file.read(MAX_IMAGE_SIZE + 1)

            if not image_data:
                return jsonify({
                    "error": "The image file is empty"
                }), 400

            if len(image_data) > MAX_IMAGE_SIZE:
                return jsonify({
                    "error": "Image must not exceed 10 MB"
                }), 413

            # Generate a unique path; do not trust user filenames.
            storage_path = (
                f"{content_type}/"
                f"{uuid.uuid4().hex}.{extension}"
            )

            content_type_header = (
                file.mimetype or "application/octet-stream"
            )

            supabase.storage.from_(BUCKET).upload(
                storage_path,
                image_data,
                {
                    "content-type": content_type_header
                }
            )

            return jsonify({
                "success": True,
                "message": "Image uploaded successfully",
                "image_url": storage_path,
                "image_access_url": make_image_url(
                    supabase,
                    storage_path
                )
            }), 201

        except Exception as error:
            print("CONTENT IMAGE UPLOAD ERROR:", error)

            return jsonify({
                "error": "Failed to upload image"
            }), 500

    # -----------------------------------------------------
    # ADMIN CREATE ROUTES
    # -----------------------------------------------------

    @content_bp.post("/team")
    @admin_required
    def create_team_member():
        return create_content(
            supabase,
            "team_members"
        )

    @content_bp.post("/events")
    @admin_required
    def create_event():
        return create_content(
            supabase,
            "events"
        )

    @content_bp.post("/collaborations")
    @admin_required
    def create_collaboration():
        return create_content(
            supabase,
            "collaborations"
        )

    # -----------------------------------------------------
    # ADMIN UPDATE ROUTES
    # -----------------------------------------------------

    @content_bp.put("/team/<record_id>")
    @admin_required
    def update_team_member(record_id):
        return update_content(
            supabase,
            "team_members",
            record_id
        )

    @content_bp.put("/events/<record_id>")
    @admin_required
    def update_event(record_id):
        return update_content(
            supabase,
            "events",
            record_id
        )

    @content_bp.put("/collaborations/<record_id>")
    @admin_required
    def update_collaboration(record_id):
        return update_content(
            supabase,
            "collaborations",
            record_id
        )

    # -----------------------------------------------------
    # ADMIN DELETE ROUTES
    # -----------------------------------------------------

    @content_bp.delete("/team/<record_id>")
    @admin_required
    def delete_team_member(record_id):
        return delete_content(
            supabase,
            "team_members",
            record_id
        )

    @content_bp.delete("/events/<record_id>")
    @admin_required
    def delete_event(record_id):
        return delete_content(
            supabase,
            "events",
            record_id
        )

    @content_bp.delete("/collaborations/<record_id>")
    @admin_required
    def delete_collaboration(record_id):
        return delete_content(
            supabase,
            "collaborations",
            record_id
        )

    return content_bp
