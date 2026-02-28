# 🔍 TruthLens AI – Real-Time Fake News Detector

> **Hackathon Project** — A hybrid AI system combining a fine-tuned transformer model with heuristic analysis to detect fake news in real time.

---

## 🧠 Problem Statement

Misinformation spreads faster than facts. Traditional ML models trained on biased datasets often produce skewed predictions. **TruthLens AI** solves this by layering intelligent heuristic analysis on top of model inference — delivering reliable results even with an imperfect model.

## 💡 Solution — Hybrid AI Approach

```
Final Prediction = Model Output + Heuristic Analysis + Override Logic
```

| Component | Role |
|-----------|------|
| **Fine-tuned BERT model** | Initial classification (REAL / FAKE) |
| **Heuristic engine** | Detects sensational language, ALL CAPS, clickbait phrases, medical misinformation |
| **Override logic** | Flips REAL → FAKE when heuristic signals are strong (score > 0.5) |

## ✨ Features

- 🤖 Fine-tuned transformer model for fake news classification
- 🧪 Heuristic detection of clickbait, sensational language, and misinformation markers
- 🐦 Real-time Twitter analysis via Tweepy (Twitter API v2)
- 📊 Trust score (0–100) with human-readable labels
- ⚡ Override warnings when heuristics correct the model
- 🎨 **Two UIs**: Premium React frontend + Streamlit dashboard

## 📁 Project Structure

```
TruthLens-AI/
├── app.py                        # Streamlit UI
├── server.py                     # FastAPI backend for React frontend
├── requirements.txt
├── README.md
│
├── fine_tuned_model/             # Local model weights
│   ├── config.json
│   ├── model.safetensors
│   ├── tokenizer.json
│   └── tokenizer_config.json
│
├── services/
│   ├── model_loader.py           # Model loading with fallback
│   └── twitter_service.py        # Twitter API integration
│
├── utils/
│   ├── predictor.py              # Hybrid prediction engine
│   ├── scoring.py                # Trust score computation
│   └── validators.py             # Input validation
│
└── frontend/                     # React frontend
    ├── package.json
    ├── public/index.html
    └── src/
        ├── index.js
        ├── App.js
        └── components/
            └── TruthLensAI.jsx   # Main UI component
```

## 🚀 Setup

### 1. Install Python dependencies

```bash
pip install -r requirements.txt
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
```

## ▶️ Running the App

### Option A: React Frontend + FastAPI Backend (Recommended for demo)

**Terminal 1 – Start the backend:**
```bash
uvicorn server:app --reload --port 8000
```

**Terminal 2 – Start the frontend:**
```bash
cd frontend
npm start
```

- Backend API: http://localhost:8000
- React Frontend: http://localhost:3000

### Option B: Streamlit (Standalone, all-in-one)

```bash
streamlit run app.py
```

Opens at http://localhost:8501

## 🐦 Twitter Setup (Optional)

1. Get a Bearer Token from [developer.twitter.com](https://developer.twitter.com)

**Windows:**
```cmd
set TWITTER_BEARER_TOKEN=your_token_here
```

**Linux / Mac:**
```bash
export TWITTER_BEARER_TOKEN=your_token_here
```

## 🎬 Demo Steps

1. **Start backend**: `uvicorn server:app --reload --port 8000`
2. **Start frontend**: `cd frontend && npm start`
3. **Test fake news**: Enter *"BREAKING: Scientists discover miracle cure that Big Pharma is hiding!!!"*
4. **Test real news**: Enter *"The city council approved the 2026 infrastructure budget today."*
5. **Observe**: Trust scores, risk levels, override warnings, and recommendations

## 🛡️ Resilience

| Scenario | Behavior |
|----------|----------|
| No `fine_tuned_model/` folder | Falls back to HuggingFace hub model |
| Model fails to load | Uses heuristic-only mode |
| No Twitter token | Returns empty list, shows friendly message |
| API rate limit | Graceful error handling, no crash |

---

**Built with ❤️ for the hackathon**