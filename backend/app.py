
from flask import Flask, request, jsonify
from flask_cors import CORS

from detector import scan_domain

app = Flask(__name__)
CORS(app)


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Welcome to BankShield AI",
        "status": "Backend running"
    })


@app.route("/api/scan", methods=["POST"])
def scan():
    data = request.get_json(silent=True) or {}

    domain = data.get("domain") or data.get("url")

    if not isinstance(domain, str) or not domain.strip():
        return jsonify({"error": "Please provide a valid domain"}), 400

    try:
        result = scan_domain(domain.strip())

        # Convert backend result into the frontend's expected format
        risk_level = str(result.get("risk_level", "Low")).capitalize()

        if risk_level not in ("Low", "Medium", "High"):
            risk_level = "High" if result.get("risk_score", 0) >= 70 else (
                "Medium" if result.get("risk_score", 0) >= 35 else "Low"
            )

        return jsonify({
            "domain": result.get("domain", domain),
            "matched_bank": result.get("matched_bank", "None detected"),
            "risk_score": int(result.get("risk_score", 0)),
            "risk_level": risk_level,
            "reasons": result.get("reasons", [])
        }), 200

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except Exception:
        app.logger.exception("Unexpected scanning error")
        return jsonify({"error": "Internal server error"}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
