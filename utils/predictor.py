"""
TruthLens AI – Hybrid Predictor
Combines model inference with heuristic analysis to overcome model bias.
"""

import re

# ── Heuristic word / phrase lists ───────────────────────────────────────
FAKE_WORDS = [
    "breaking", "shocking", "miracle", "secret", "exposed", "urgent",
    "unbelievable", "horrifying", "conspiracy", "banned", "censored",
    "terrifying", "explosive", "bombshell",
]

FAKE_PHRASES = [
    "you won't believe",
    "share this",
    "forwarded message",
    "share before deleted",
    "they don't want you to know",
    "mainstream media won't tell you",
    "wake up people",
    "this is huge",
    "exposed the truth",
    "100% proven",
    "doctors hate this",
]

MEDICAL_CLAIMS = [
    "cures cancer",
    "instant cure",
    "miracle drug",
    "big pharma",
    "kills 99%",
    "home remedy",
    "they don't want you to know",
    "FDA approved secret",
]


def _heuristic_score(text: str) -> float:
    """Return a score between 0 (looks real) and 1 (looks fake)."""
    lower = text.lower()
    signals: list[float] = []

    # 1. Sensational words
    word_hits = sum(1 for w in FAKE_WORDS if w in lower)
    signals.append(min(word_hits / 3.0, 1.0))

    # 2. Suspicious phrases
    phrase_hits = sum(1 for p in FAKE_PHRASES if p in lower)
    signals.append(min(phrase_hits / 2.0, 1.0))

    # 3. Medical mis-information phrases
    med_hits = sum(1 for m in MEDICAL_CLAIMS if m in lower)
    signals.append(min(med_hits / 1.0, 1.0))

    # 4. ALL-CAPS ratio (more than 40 % caps → suspicious)
    alpha_chars = [c for c in text if c.isalpha()]
    if alpha_chars:
        caps_ratio = sum(1 for c in alpha_chars if c.isupper()) / len(alpha_chars)
        signals.append(1.0 if caps_ratio > 0.6 else caps_ratio / 0.6)
    else:
        signals.append(0.0)

    # 5. Excessive exclamation / question marks
    excl_count = text.count("!") + text.count("?")
    signals.append(min(excl_count / 5.0, 1.0))

    # 6. URL / link spam (multiple links)
    url_count = len(re.findall(r"https?://", text))
    signals.append(min(url_count / 3.0, 1.0))

    # Weighted average
    weights = [0.25, 0.25, 0.20, 0.15, 0.10, 0.05]
    score = sum(w * s for w, s in zip(weights, signals))
    return round(min(score, 1.0), 4)


def _normalize_label(raw_label: str) -> str:
    """Map model output labels to REAL / FAKE."""
    label = raw_label.upper().strip()
    if label in ("REAL", "LABEL_0", "TRUE", "RELIABLE"):
        return "REAL"
    return "FAKE"


def predict(text: str, classifier) -> dict:
    """
    Hybrid prediction: model + heuristics.

    Returns
    -------
    dict with keys: label, confidence, model_label, heuristic_score, override
    """
    # ── 1. Model inference ──────────────────────────────────────────────
    model_label = "UNKNOWN"
    model_confidence = 0.0

    if classifier is not None:
        try:
            result = classifier(text[:512])[0]
            model_label = _normalize_label(result["label"])
            model_confidence = round(result["score"], 4)
        except Exception:
            model_label = "UNKNOWN"
            model_confidence = 0.0

    # ── 2. Heuristic analysis ───────────────────────────────────────────
    h_score = _heuristic_score(text)

    # ── 3. Override logic ───────────────────────────────────────────────
    override = False
    final_label = model_label

    if model_label == "REAL" and h_score > 0.5:
        final_label = "FAKE"
        override = True

    # If model failed, rely purely on heuristics
    if model_label == "UNKNOWN":
        final_label = "FAKE" if h_score > 0.35 else "REAL"

    # ── 4. Adjusted confidence ──────────────────────────────────────────
    if override:
        confidence = round(0.5 + h_score * 0.4, 4)
    elif model_label == "UNKNOWN":
        confidence = round(0.4 + h_score * 0.3, 4)
    else:
        confidence = model_confidence

    return {
        "label": final_label,
        "confidence": confidence,
        "model_label": model_label,
        "heuristic_score": h_score,
        "override": override,
    }
