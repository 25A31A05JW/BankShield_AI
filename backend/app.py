
from flask import Flask, request, jsonify
from flask_cors import CORS

from detector import scan_domain


# Create Flask application
app = Flask(__name__)

# Allow frontend communication
CORS(app)


# Home route
@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "message": "Welcome to BankShield AI",
        "status": "Backend running"
    })


# Domain scanning API
@app.route("/api/scan", methods=["POST"])
def scan():

    data = request.get_json(silent=True)

    # Check JSON input
    if not isinstance(data, dict):
        return jsonify({
            "error": "Send a valid JSON object"
        }), 400

    # Get URL or domain
    url = data.get("url") or data.get("domain")

    if not isinstance(url, str) or not url.strip():
        return jsonify({
            "error": "Please provide a valid URL or domain"
        }), 400

    try:

        # Scan the domain
        result = scan_domain(url)

        return jsonify(result), 200

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400

    except Exception:

        app.logger.exception("Unexpected scanning error")

        return jsonify({
            "error": "Internal server error"
        }), 500


# Run Flask server
if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
