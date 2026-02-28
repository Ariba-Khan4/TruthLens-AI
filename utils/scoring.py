"""
TruthLens AI – Trust Scoring
Converts a prediction dict into a human-readable trust score (0–100).
"""


def compute_trust_score(prediction: dict) -> int:
    """
    Map a prediction to a 0–100 trust score.

    REAL + high confidence → high score
    FAKE + high confidence → low score
    """
    label = prediction.get("label", "UNKNOWN")
    confidence = prediction.get("confidence", 0.5)
    h_score = prediction.get("heuristic_score", 0.0)

    if label == "REAL":
        # Start at 60, scale up to 95 with confidence, penalise if heuristic score is notable
        base = 60 + int(confidence * 35)
        penalty = int(h_score * 20)
        score = max(base - penalty, 40)
    elif label == "FAKE":
        # Start at 40, scale down with confidence
        base = 40 - int(confidence * 30)
        score = max(base, 5)
    else:
        score = 50  # unknown

    return min(score, 100)


def trust_label(score: int) -> str:
    """Human-readable label for a trust score."""
    if score >= 75:
        return "✅ Highly Trustworthy"
    elif score >= 50:
        return "⚠️ Somewhat Trustworthy"
    elif score >= 25:
        return "🔶 Low Trust"
    else:
        return "🚨 Very Low Trust"
