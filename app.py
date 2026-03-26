
from flask import Flask, render_template, request, jsonify, session
import random

app = Flask(__name__)
app.secret_key = "cognicheck_demo_2024"

# ── word pairs for memory test ──────────────────────────────────────────────
WORD_PAIRS = [
    ("ocean", "piano"), ("fire", "clock"), ("apple", "mountain"),
    ("river", "candle"), ("bridge", "falcon"), ("storm", "lantern"),
]

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/test")
def test():
    return render_template("test.html")

@app.route("/results")
def results():
    return render_template("results.html")

# ── memory ───────────────────────────────────────────────────────────────────
@app.route("/memory", methods=["POST"])
def memory():
    data = request.get_json()
    answers = data.get("answers", {})   # { "fire": "clock", ... }
    pairs   = data.get("pairs", [])     # [["fire","storm"], ...]

    correct = 0
    for cue, target in pairs:
        if answers.get(cue, "").strip().lower() == target.lower():
            correct += 1

    total = max(len(pairs), 1)
    score = round((correct / total) * 100)
    session["memory_score"] = score
    return jsonify({"score": score, "correct": correct, "total": total})

# ── speech ────────────────────────────────────────────────────────────────────
@app.route("/speech", methods=["POST"])
def speech():
    data      = request.get_json()
    text      = data.get("text", "").strip()
    prompt    = data.get("prompt", "")

    words     = len(text.split()) if text else 0

    # Rule-based scoring
    if words == 0:
        score = 20
    elif words < 5:
        score = 35
    elif words < 15:
        score = 55 + min(words, 15) * 2
    else:
        score = min(85 + (words - 15), 98)

    # Fluency boost: penalise very short responses
    fluency   = min(100, int((words / 30) * 100))
    coherence = min(100, score + random.randint(-5, 5))
    final     = round((score * 0.5) + (fluency * 0.25) + (coherence * 0.25))

    session["speech_score"] = final
    return jsonify({
        "score": final,
        "word_count": words,
        "fluency": fluency,
        "coherence": coherence
    })

# ── eye tracking ──────────────────────────────────────────────────────────────
@app.route("/eye", methods=["POST"])
def eye():
    data   = request.get_json()
    score  = data.get("raw_score", 75)          # sent from JS mouse-tracking
    score  = max(0, min(100, int(score)))
    session["eye_score"] = score
    return jsonify({"score": score})

# ── analyze ───────────────────────────────────────────────────────────────────
@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.get_json()

    memory = data.get("memory_score", session.get("memory_score", 70))
    speech = data.get("speech_score", session.get("speech_score", 70))
    eye    = data.get("eye_score",    session.get("eye_score",    70))

    cognitive_score = round(memory * 0.40 + speech * 0.30 + eye * 0.30)

    if cognitive_score >= 75:
        risk      = "Low"
        risk_code = "low"
        summary   = "Your cognitive indicators are within a healthy range. Memory recall, verbal fluency, and visual attention all appear well-functioning."
        recommendation = "Continue mental exercises, stay physically active, and maintain regular sleep patterns to preserve cognitive health."
    elif cognitive_score >= 50:
        risk      = "Moderate"
        risk_code = "moderate"
        summary   = "Some cognitive indicators show mild variation. This may reflect fatigue, stress, or early signs that merit attention."
        recommendation = "Consider consulting a healthcare professional for a comprehensive evaluation. Mindfulness, brain training apps, and a balanced lifestyle may help."
    else:
        risk      = "High"
        risk_code = "high"
        summary   = "Multiple cognitive indicators are below expected ranges. This screening suggests a need for professional follow-up."
        recommendation = "We strongly recommend consulting a neurologist or cognitive specialist for a thorough clinical assessment. Early intervention is beneficial."

    return jsonify({
        "cognitive_score": cognitive_score,
        "memory_score":    memory,
        "speech_score":    speech,
        "eye_score":       eye,
        "risk":            risk,
        "risk_code":       risk_code,
        "summary":         summary,
        "recommendation":  recommendation,
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)
