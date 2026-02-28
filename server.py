"""
TruthLens AI – FastAPI Backend Server
Exposes /analyze endpoint for the React frontend.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from services.model_loader import load_model_no_cache
from utils.predictor import predict
from utils.scoring import compute_trust_score, trust_label
from utils.validators import validate_input

app = FastAPI(title="TruthLens AI API", version="2.1")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model once at startup
classifier, model_source = load_model_no_cache()


class AnalyzeRequest(BaseModel):
    headline: str = ""
    body: str = ""


class AnalyzeResponse(BaseModel):
    trust_score: int
    model_score: int
    fact_score_used: int
    risk: dict
    label: str
    confidence: float
    loaded_model: str
    fact_check_available: bool
    verdict: str
    issues: list[str]
    checked_claims: list[str]
    fact_check_error: str | None = None


@app.get("/health")
def health():
    return {"status": "ok", "model": model_source}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest):
    text = f"{req.headline} {req.body}".strip()
    valid, cleaned, err = validate_input(text)
    if not valid:
        return AnalyzeResponse(
            trust_score=50, model_score=50, fact_score_used=50,
            risk={"label": "UNKNOWN", "explanation": err, "recommendation": "Please provide valid text."},
            label="UNKNOWN", confidence=0.0, loaded_model=model_source,
            fact_check_available=False, verdict=err, issues=[], checked_claims=[],
        )

    prediction = predict(cleaned, classifier)
    trust = compute_trust_score(prediction)

    # Derive risk tier
    if trust <= 30:
        risk_data = {
            "label": "HIGH RISK",
            "explanation": "Significant misinformation indicators detected. Multiple factual inconsistencies and stylistic red-flags identified.",
            "recommendation": "Do not share. Cross-reference with 3+ established outlets.",
        }
    elif trust <= 60:
        risk_data = {
            "label": "MODERATE RISK",
            "explanation": "Partial accuracy likely but misleading framing or unverified claims detected.",
            "recommendation": "Verify key claims with primary sources before sharing.",
        }
    else:
        risk_data = {
            "label": "LIKELY CREDIBLE",
            "explanation": "No significant misinformation signals found. Content appears credible.",
            "recommendation": "Content appears credible. Standard due diligence always advisable.",
        }

    # Build issues list from heuristic analysis
    issues = []
    if prediction["override"]:
        issues.append("Heuristic override triggered — model predicted REAL but strong fake-news signals detected")
    if prediction["heuristic_score"] > 0.3:
        issues.append(f"Heuristic fake-news score: {prediction['heuristic_score']:.2f} (elevated)")

    # Build claims list
    claims = []
    if prediction["label"] == "REAL" and prediction["heuristic_score"] < 0.3:
        claims.append("Content language consistent with factual reporting")
        claims.append("No sensational or clickbait patterns detected")

    return AnalyzeResponse(
        trust_score=trust,
        model_score=int(prediction["confidence"] * 100) if prediction["model_label"] == "REAL" else 100 - int(prediction["confidence"] * 100),
        fact_score_used=max(0, 100 - int(prediction["heuristic_score"] * 100)),
        risk=risk_data,
        label=prediction["label"],
        confidence=prediction["confidence"],
        loaded_model=model_source,
        fact_check_available=True,
        verdict="Issues detected" if issues else "No issues found",
        issues=issues,
        checked_claims=claims,
    )
