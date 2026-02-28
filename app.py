"""
TruthLens AI – Real-Time Fake News Detector
Streamlit application entry point.
"""

import streamlit as st

# ── Page config (must be first Streamlit command) ───────────────────────
st.set_page_config(
    page_title="TruthLens AI – Fake News Detector",
    page_icon="🔍",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ── Imports ─────────────────────────────────────────────────────────────
from services.model_loader import load_model
from services.twitter_service import fetch_tweets
from utils.predictor import predict
from utils.scoring import compute_trust_score, trust_label
from utils.validators import validate_input

# ── Custom CSS ──────────────────────────────────────────────────────────
st.markdown("""
<style>
    /* ── Global ─────────────────────────────────────────────── */
    .block-container { padding-top: 1.5rem; }

    /* ── Header gradient ────────────────────────────────────── */
    .hero-header {
        background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
        padding: 2rem 2.5rem;
        border-radius: 16px;
        margin-bottom: 1.5rem;
        text-align: center;
    }
    .hero-header h1 {
        color: #ffffff;
        font-size: 2.4rem;
        margin: 0;
        font-weight: 800;
        letter-spacing: -0.5px;
    }
    .hero-header p {
        color: #b8b8ff;
        font-size: 1.1rem;
        margin-top: .4rem;
    }

    /* ── Result cards ───────────────────────────────────────── */
    .result-card {
        background: #1e1e2f;
        border-radius: 14px;
        padding: 1.6rem;
        margin: .8rem 0;
        border-left: 5px solid;
    }
    .result-card.fake  { border-color: #ff4b4b; }
    .result-card.real  { border-color: #00c853; }

    .badge {
        display: inline-block;
        padding: 6px 18px;
        border-radius: 20px;
        font-weight: 700;
        font-size: 1rem;
        color: #fff;
    }
    .badge.fake { background: #ff4b4b; }
    .badge.real { background: #00c853; }

    /* ── Override banner ────────────────────────────────────── */
    .override-banner {
        background: linear-gradient(90deg, #ff9800, #ff5722);
        color: #fff;
        padding: 10px 18px;
        border-radius: 10px;
        margin-top: 10px;
        font-weight: 600;
    }

    /* ── Tweet card ─────────────────────────────────────────── */
    .tweet-card {
        background: #1a1a2e;
        border-radius: 12px;
        padding: 1.2rem;
        margin-bottom: .8rem;
        border: 1px solid #333;
    }

    /* ── Sidebar ────────────────────────────────────────────── */
    [data-testid="stSidebar"] {
        background: #0f0c29;
    }

    /* ── Metric overrides ───────────────────────────────────── */
    [data-testid="stMetricValue"] { font-size: 1.5rem !important; }
</style>
""", unsafe_allow_html=True)

# ── Header ──────────────────────────────────────────────────────────────
st.markdown("""
<div class="hero-header">
    <h1>🔍 TruthLens AI</h1>
    <p>Real-Time Fake News Detector · Hybrid AI + Heuristic Analysis</p>
</div>
""", unsafe_allow_html=True)

# ── Load model ──────────────────────────────────────────────────────────
classifier, model_source = load_model()

# ── Sidebar ─────────────────────────────────────────────────────────────
with st.sidebar:
    st.image("https://img.icons8.com/fluency/96/news.png", width=72)
    st.markdown("## About")
    st.markdown(
        "**TruthLens AI** uses a hybrid approach combining a fine-tuned "
        "transformer model with heuristic analysis to detect fake news in real time."
    )
    st.divider()
    st.markdown("### Model Status")
    if classifier is not None:
        st.success(f"✅ Loaded: {model_source}")
    else:
        st.error(f"❌ {model_source}")
    st.divider()
    st.caption("Built for hackathon demo · 2026")


# ═══════════════════════════════════════════════════════════════════════
# Helper — render a prediction result
# ═══════════════════════════════════════════════════════════════════════
def render_result(prediction: dict, text_preview: str | None = None):
    """Render a styled prediction card."""
    label = prediction["label"]
    css_class = "fake" if label == "FAKE" else "real"
    trust = compute_trust_score(prediction)
    t_label = trust_label(trust)

    if text_preview:
        st.markdown(f'<div class="tweet-card">📝 {text_preview[:280]}</div>', unsafe_allow_html=True)

    st.markdown(f'<div class="result-card {css_class}">', unsafe_allow_html=True)

    col1, col2, col3 = st.columns(3)
    with col1:
        st.markdown(f'<span class="badge {css_class}">{label}</span>', unsafe_allow_html=True)
        st.caption("Prediction")
    with col2:
        st.metric("Confidence", f"{prediction['confidence']*100:.1f}%")
    with col3:
        st.metric("Trust Score", f"{trust}/100")

    col4, col5 = st.columns(2)
    with col4:
        st.caption(f"Model said: **{prediction['model_label']}**")
    with col5:
        st.caption(f"Heuristic score: **{prediction['heuristic_score']:.2f}**")

    st.markdown(f"**{t_label}**")

    if prediction["override"]:
        st.markdown(
            '<div class="override-banner">⚡ Heuristic Override Applied — '
            'Model predicted REAL but heuristic signals indicate FAKE</div>',
            unsafe_allow_html=True,
        )

    st.markdown("</div>", unsafe_allow_html=True)


# ═══════════════════════════════════════════════════════════════════════
# Tabs
# ═══════════════════════════════════════════════════════════════════════
tab_manual, tab_twitter = st.tabs(["📝 Manual Input", "🐦 Live Twitter Analysis"])

# ── Manual Input ────────────────────────────────────────────────────────
with tab_manual:
    st.subheader("Paste any news text or headline")
    user_text = st.text_area(
        "Enter text to analyze",
        height=160,
        placeholder="e.g. BREAKING: Scientists discover miracle cure that Big Pharma doesn't want you to know!",
    )
    analyze_btn = st.button("🔎 Analyze", type="primary", use_container_width=True)

    if analyze_btn:
        valid, cleaned, err = validate_input(user_text)
        if not valid:
            st.warning(err)
        else:
            with st.spinner("Analyzing …"):
                prediction = predict(cleaned, classifier)
            render_result(prediction)

# ── Twitter Analysis ────────────────────────────────────────────────────
with tab_twitter:
    st.subheader("Search & analyze recent tweets")
    tcol1, tcol2 = st.columns([3, 1])
    with tcol1:
        query = st.text_input("Search keyword", placeholder="e.g. breaking news")
    with tcol2:
        tweet_count = st.number_input("Tweets", min_value=1, max_value=20, value=5)

    search_btn = st.button("🐦 Fetch & Analyze", type="primary", use_container_width=True)

    if search_btn:
        if not query.strip():
            st.warning("Please enter a search keyword.")
        else:
            with st.spinner("Fetching tweets …"):
                tweets = fetch_tweets(query.strip(), count=tweet_count)

            if not tweets:
                st.info(
                    "No tweets found. This can happen if:\n"
                    "- The `TWITTER_BEARER_TOKEN` environment variable is not set\n"
                    "- The Twitter API returned no results for this query\n\n"
                    "Set your token: `set TWITTER_BEARER_TOKEN=your_token` (Windows)"
                )
            else:
                st.success(f"Fetched {len(tweets)} tweets for \"**{query}**\"")
                for i, tweet_text in enumerate(tweets, 1):
                    st.markdown(f"---\n**Tweet {i}**")
                    prediction = predict(tweet_text, classifier)
                    render_result(prediction, text_preview=tweet_text)
