"""
TruthLens AI – Model Loader
Loads the fine-tuned fake-news detection model with automatic fallback.
"""

import os
import streamlit as st
from transformers import pipeline, AutoTokenizer, AutoModelForSequenceClassification


LOCAL_MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "fine_tuned_model")
FALLBACK_MODEL = "jy46604790/Fake-News-Bert-Detect"


def _load():
    """Core loader logic shared by both cached and non-cached variants."""
    # --- Try local model first ---
    if os.path.isdir(LOCAL_MODEL_DIR):
        try:
            tokenizer = AutoTokenizer.from_pretrained(LOCAL_MODEL_DIR)
            model = AutoModelForSequenceClassification.from_pretrained(LOCAL_MODEL_DIR)
            pipe = pipeline(
                "text-classification",
                model=model,
                tokenizer=tokenizer,
                truncation=True,
                max_length=512,
            )
            return pipe, "Local fine-tuned model"
        except Exception as exc:
            print(f"⚠ Local model failed ({exc}). Trying fallback …")

    # --- Fallback to HuggingFace hub ---
    try:
        pipe = pipeline(
            "text-classification",
            model=FALLBACK_MODEL,
            truncation=True,
            max_length=512,
        )
        return pipe, f"HuggingFace hub ({FALLBACK_MODEL})"
    except Exception as exc:
        return None, f"Model load error: {exc}"


@st.cache_resource(show_spinner="Loading AI model …")
def load_model():
    """Streamlit-cached version for the Streamlit app."""
    return _load()


def load_model_no_cache():
    """Non-cached version for FastAPI server."""
    return _load()
