# CogniCheck 🧠
### AI-Powered Cognitive Risk Screening Demo

A fully-working MVP, demonstrating early cognitive risk detection across three domains: Memory, Verbal Fluency, and Visual Attention.

## 🗂 Folder Structure

```
cognicheck/
├── app.py                  ← Flask backend + scoring API
├── requirements.txt
├── templates/
│   ├── index.html          ← Landing page
│   ├── test.html           ← All 3 tests (single page)
│   └── results.html        ← Score report page
└── static/
    ├── css/
    │   └── style.css
    └── js/
        └── test.js
```

---

## 🚀 Run Locally (3 steps)

```bash
# 1. Install dependencies
pip install flask

# 2. Enter the project folder
cd cognicheck

# 3. Start the server
python app.py
```

Then open **http://localhost:5000** in your browser.

---

## 🧩 Features

| Test | Method | What it measures |
|------|--------|-----------------|
| Memory | Word-pair recall MCQ | Short-term encoding & retrieval |
| Speech | Typed response analysis | Verbal fluency, coherence, word count |
| Eye Tracking | Cursor follows moving dot | Visual attention & motor coordination |

---

## 🧮 Scoring Algorithm

```
Cognitive Score = (memory × 0.40) + (speech × 0.30) + (eye × 0.30)

≥ 75  →  Low Risk      (green)
50–74 →  Moderate Risk (yellow)
< 50  →  High Risk     (red)
```

---

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/memory` | POST | Score memory recall answers |
| `/speech` | POST | Analyse typed speech response |
| `/eye`    | POST | Store cursor-tracking accuracy |
| `/analyze`| POST | Return final cognitive score + risk level |

---

## ⚠ Disclaimer
CogniCheck is a demonstration tool for educational and research purposes only.
It is **not** a substitute for professional medical evaluation.
