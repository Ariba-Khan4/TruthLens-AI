import { useState, useEffect, useRef, useCallback } from "react";

/* ── Animated Number ── */
function AnimatedNumber({ value, duration = 1600 }) {
  const [display, setDisplay] = useState(0);
  const raf = useRef(null);
  useEffect(() => {
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const e = 1 - Math.pow(1 - p, 4);
      setDisplay(Math.round(e * value));
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [value, duration]);
  return <>{display}</>;
}

/* ── SVG Donut Ring ── */
function Ring({ score, color }) {
  const r = 54, circ = 2 * Math.PI * r;
  const [offset, setOffset] = useState(circ);
  useEffect(() => { setTimeout(() => setOffset(circ - (score / 100) * circ), 300); }, [score, circ]);
  return (
    <svg width="140" height="140" style={{ transform: "rotate(-90deg)" }}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="rgba(128,128,128,0.12)" strokeWidth="7" />
      <circle cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 1.6s cubic-bezier(0.16,1,0.3,1)", filter: `drop-shadow(0 0 10px ${color})` }} />
    </svg>
  );
}

/* ── Risk Config ── */
const RISK = {
  HIGH:     { label:"HIGH RISK",       color:"#E53E3E", bg:"rgba(229,62,62,0.08)",  border:"rgba(229,62,62,0.3)",  icon:"⚠",  explanation:"Significant misinformation indicators detected. Multiple factual inconsistencies and stylistic red-flags identified. Exercise extreme caution.", recommendation:"Do not share. Cross-reference with 3+ established outlets. Consider reporting to fact-checking organizations." },
  MODERATE: { label:"MODERATE RISK",   color:"#E8A838", bg:"rgba(232,168,56,0.08)", border:"rgba(232,168,56,0.3)", icon:"◈",  explanation:"Partial accuracy likely but misleading framing or unverified statistics detected. Content may lack crucial context or be selectively presented.", recommendation:"Verify key claims with primary sources before sharing. Watch for emotional manipulation or confirmation bias." },
  CREDIBLE: { label:"LIKELY CREDIBLE", color:"#38B2AC", bg:"rgba(56,178,172,0.08)", border:"rgba(56,178,172,0.3)", icon:"✦",  explanation:"No significant misinformation signals found. Content aligns with verifiable sources and employs measured, professional journalistic language.", recommendation:"Content appears credible. Standard due diligence always advisable for critical decisions." },
};
const getRisk = s => s <= 30 ? RISK.HIGH : s <= 60 ? RISK.MODERATE : RISK.CREDIBLE;

/* ══════════════════════════════════════════════════════════
   MAGNIFYING GLASS CANVAS HERO
══════════════════════════════════════════════════════════ */
function MagnifyingGlassHero({ dark }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const state = useRef({
    gx: 300, gy: 120,
    tx: 300, ty: 120,
    angle: 0,
    interacting: false,
    particles: [],
    W: 0, H: 0,
  });
  const rafRef = useRef(null);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const container = containerRef.current;
    const s = state.current;

    s.particles = Array.from({ length: 55 }, () => ({
      x: Math.random(), y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00025,
      vy: (Math.random() - 0.5) * 0.00025,
      r: Math.random() * 1.8 + 0.4,
      alpha: Math.random() * 0.35 + 0.08,
    }));

    const resize = () => {
      s.W = canvas.width = container.offsetWidth;
      s.H = canvas.height = container.offsetHeight;
      s.tx = s.gx = s.W * 0.5;
      s.ty = s.gy = s.H * 0.42;
    };
    resize();
    window.addEventListener("resize", resize);

    const render = () => {
      const { W, H, particles } = s;
      ctx.clearRect(0, 0, W, H);

      // Background
      ctx.fillStyle = dark ? "#0D0E11" : "#F5F1EB";
      ctx.fillRect(0, 0, W, H);

      // Grid
      ctx.strokeStyle = dark ? "rgba(255,255,255,0.028)" : "rgba(0,0,0,0.045)";
      ctx.lineWidth = 1;
      const gs = 48;
      for (let x = 0; x <= W; x += gs) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += gs) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // Particles
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = 1; if (p.x > 1) p.x = 0;
        if (p.y < 0) p.y = 1; if (p.y > 1) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x * W, p.y * H, p.r, 0, Math.PI * 2);
        ctx.fillStyle = dark ? `rgba(200,175,120,${p.alpha})` : `rgba(80,60,20,${p.alpha * 0.6})`;
        ctx.fill();
      });

      // Auto orbit
      s.angle += 0.007;
      if (!s.interacting) {
        s.tx = W * 0.5 + W * 0.32 * Math.cos(s.angle);
        s.ty = H * 0.45 + H * 0.22 * Math.sin(s.angle * 0.75);
      }

      // Smooth lerp
      s.gx += (s.tx - s.gx) * 0.055;
      s.gy += (s.ty - s.gy) * 0.055;

      const { gx, gy } = s;
      const GR = Math.min(W, H) * 0.175;

      // ── Outer ambient glow ──
      const glow = ctx.createRadialGradient(gx, gy, GR * 0.3, gx, gy, GR * 2.5);
      glow.addColorStop(0, dark ? "rgba(136,212,204,0.07)" : "rgba(26,122,115,0.05)");
      glow.addColorStop(1, "transparent");
      ctx.beginPath(); ctx.arc(gx, gy, GR * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = glow; ctx.fill();

      // ── Clipped magnified region ──
      ctx.save();
      ctx.beginPath();
      ctx.arc(gx, gy, GR - 2, 0, Math.PI * 2);
      ctx.clip();

      // Magnified bg
      const lensGrad = ctx.createRadialGradient(gx - GR * 0.2, gy - GR * 0.2, 0, gx, gy, GR);
      lensGrad.addColorStop(0, dark ? "#1E2130" : "#FFFFFF");
      lensGrad.addColorStop(1, dark ? "#14161C" : "#F0EDE6");
      ctx.fillStyle = lensGrad; ctx.fillRect(gx - GR, gy - GR, GR * 2, GR * 2);

      // Magnified grid (zoomed 2.5x)
      ctx.strokeStyle = dark ? "rgba(200,175,120,0.09)" : "rgba(80,60,20,0.08)";
      ctx.lineWidth = 0.8;
      const mgs = gs / 2.5;
      const offX = ((gx / 2.5) % mgs), offY = ((gy / 2.5) % mgs);
      for (let x = gx - GR - offX; x < gx + GR + mgs; x += mgs) { ctx.beginPath(); ctx.moveTo(x, gy - GR); ctx.lineTo(x, gy + GR); ctx.stroke(); }
      for (let y = gy - GR - offY; y < gy + GR + mgs; y += mgs) { ctx.beginPath(); ctx.moveTo(gx - GR, y); ctx.lineTo(gx + GR, y); ctx.stroke(); }

      // Magnified text (zoomed, centered on title)
      const zoom = 2.5;
      const titleY = H * 0.5;
      const fontSize = Math.min(W, H) * 0.105;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.scale(zoom, zoom);
      ctx.translate(-(gx) / zoom + W / (2 * zoom), -(gy) / zoom + titleY / zoom);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // "Truth" — zoomed, bold, glowing
      ctx.font = `300 ${fontSize}px 'Cormorant Garamond', Georgia, serif`;
      ctx.fillStyle = dark ? "#F0D88A" : "#7A4F00";
      ctx.shadowColor = dark ? "#DCC8A0" : "#C49A00";
      ctx.shadowBlur = 8;
      ctx.fillText("Truth", -W * 0.073, 0);

      // "Lens" — italic, teal, glowing
      ctx.font = `italic 300 ${fontSize}px 'Cormorant Garamond', Georgia, serif`;
      ctx.fillStyle = dark ? "#6EE7E0" : "#0A6B64";
      ctx.shadowColor = dark ? "#38B2AC" : "#0A6B64";
      ctx.shadowBlur = 12;
      ctx.fillText("Lens", W * 0.073, 0);
      ctx.shadowBlur = 0;
      ctx.restore();

      // Scan line animation inside lens
      const scanY = ((Date.now() * 0.05) % (GR * 2)) + gy - GR;
      const scanGrad = ctx.createLinearGradient(0, scanY - 4, 0, scanY + 4);
      scanGrad.addColorStop(0, "transparent");
      scanGrad.addColorStop(0.5, dark ? "rgba(136,212,204,0.12)" : "rgba(26,122,115,0.08)");
      scanGrad.addColorStop(1, "transparent");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(gx - GR, scanY - 4, GR * 2, 8);

      ctx.restore();

      // ── Glass rim — metallic ──
      const rim = ctx.createLinearGradient(gx - GR, gy - GR, gx + GR, gy + GR);
      rim.addColorStop(0, dark ? "rgba(255,245,200,0.7)" : "rgba(255,235,150,0.85)");
      rim.addColorStop(0.25, dark ? "rgba(200,170,100,0.5)" : "rgba(180,130,30,0.6)");
      rim.addColorStop(0.5, dark ? "rgba(80,60,30,0.7)" : "rgba(100,70,10,0.5)");
      rim.addColorStop(0.75, dark ? "rgba(200,170,100,0.5)" : "rgba(180,130,30,0.6)");
      rim.addColorStop(1, dark ? "rgba(255,245,200,0.7)" : "rgba(255,235,150,0.85)");

      ctx.beginPath();
      ctx.arc(gx, gy, GR + 11, 0, Math.PI * 2);
      ctx.arc(gx, gy, GR - 1, 0, Math.PI * 2, true);
      ctx.fillStyle = rim; ctx.fill();

      // Inner rim shadow
      ctx.beginPath(); ctx.arc(gx, gy, GR - 1, 0, Math.PI * 2);
      ctx.strokeStyle = dark ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.15)";
      ctx.lineWidth = 2; ctx.stroke();

      // Lens sheen
      const sheen = ctx.createRadialGradient(gx - GR * 0.38, gy - GR * 0.42, 0, gx, gy, GR);
      sheen.addColorStop(0, "rgba(255,255,255,0.2)");
      sheen.addColorStop(0.4, "rgba(255,255,255,0.06)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      ctx.beginPath(); ctx.arc(gx, gy, GR - 1, 0, Math.PI * 2);
      ctx.fillStyle = sheen; ctx.fill();

      // ── Handle ──
      const handleAngle = Math.atan2(H * 0.78 - gy, W * 0.72 - gx);
      const h1x = gx + Math.cos(handleAngle) * (GR + 2);
      const h1y = gy + Math.sin(handleAngle) * (GR + 2);
      const h2x = gx + Math.cos(handleAngle) * (GR + 72);
      const h2y = gy + Math.sin(handleAngle) * (GR + 72);

      // Handle shadow
      ctx.beginPath(); ctx.moveTo(h1x + 3, h1y + 3); ctx.lineTo(h2x + 3, h2y + 3);
      ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 13; ctx.lineCap = "round"; ctx.stroke();

      // Handle body
      const hGrad = ctx.createLinearGradient(h1x, h1y, h2x, h2y);
      hGrad.addColorStop(0, dark ? "#D4B060" : "#C49020");
      hGrad.addColorStop(0.5, dark ? "#8B6030" : "#7A4010");
      hGrad.addColorStop(1, dark ? "#5A3818" : "#4A2208");
      ctx.beginPath(); ctx.moveTo(h1x, h1y); ctx.lineTo(h2x, h2y);
      ctx.strokeStyle = hGrad; ctx.lineWidth = 11; ctx.stroke();

      // Handle highlight
      ctx.beginPath(); ctx.moveTo(h1x, h1y); ctx.lineTo(h2x, h2y);
      ctx.strokeStyle = dark ? "rgba(255,220,120,0.35)" : "rgba(255,200,80,0.45)";
      ctx.lineWidth = 3; ctx.stroke();

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(rafRef.current); window.removeEventListener("resize", resize); };
  }, [dark]);

  const handleMove = useCallback((e) => {
    const rect = containerRef.current.getBoundingClientRect();
    const cx = (e.clientX ?? e.touches?.[0]?.clientX) - rect.left;
    const cy = (e.clientY ?? e.touches?.[0]?.clientY) - rect.top;
    state.current.tx = cx;
    state.current.ty = cy;
    state.current.interacting = true;
    setHint(true);
  }, []);

  const handleLeave = useCallback(() => {
    state.current.interacting = false;
    setHint(false);
  }, []);

  return (
    <div ref={containerRef} style={{ position: "relative", width: "100%", height: "320px", cursor: "crosshair" }}
      onMouseMove={handleMove} onTouchMove={handleMove}
      onMouseLeave={handleLeave} onTouchEnd={handleLeave}>
      <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />
      {/* Static base text (barely visible outside lens) */}
      <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", pointerEvents:"none", userSelect:"none" }}>
        <div style={{ textAlign:"center" }}>
          <div style={{
            fontFamily:"'Cormorant Garamond',Georgia,serif",
            fontSize:"clamp(3rem,7vw,5.5rem)",
            fontWeight:300, letterSpacing:"-2px", lineHeight:1,
            color: dark ? "rgba(220,200,160,0.13)" : "rgba(100,60,10,0.1)",
          }}>
            Truth<span style={{ fontStyle:"italic", color: dark ? "rgba(136,212,204,0.13)" : "rgba(26,122,115,0.1)" }}>Lens</span>
          </div>
          <div style={{
            fontFamily:"'DM Mono',monospace",
            fontSize:"0.65rem", letterSpacing:"5px",
            color: dark ? "rgba(220,200,160,0.22)" : "rgba(100,60,10,0.18)",
            marginTop:"0.9rem", textTransform:"uppercase",
          }}>
            {hint ? "← Drag the lens to explore →" : "Move cursor to control magnifying glass"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════════════════════ */
export default function TruthLensApp() {
  const [dark, setDark] = useState(true);
  const [headline, setHeadline] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [visible, setVisible] = useState(false);
  const [tilt, setTilt] = useState({});
  const [apiError, setApiError] = useState(null);
  const cardRef = useRef(null);

  const d = dark;
  const css = {
    bg: d ? "#0D0E11" : "#F5F1EB",
    surface: d ? "#14161C" : "#FFFFFF",
    border: d ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.1)",
    text: d ? "#E8E4DC" : "#1A1208",
    textMuted: d ? "rgba(232,228,220,0.42)" : "rgba(26,18,8,0.42)",
    gold: d ? "#DCC8A0" : "#8B6914",
    teal: d ? "#88D4CC" : "#1A7A73",
    inputBg: d ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.035)",
  };

  // ── API base URL — update this if your FastAPI runs on a different port ──
  const API_BASE = "http://localhost:8000";

  const analyze = async () => {
    const text = (headline + " " + body).trim();
    if (text.length < 5) return;
    setLoading(true); setVisible(false); setReport(null); setApiError(null);

    try {
      const res = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headline, body }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Server error ${res.status}`);
      }

      const data = await res.json();

      // Map FastAPI response fields to what the UI expects
      setReport({
        trust_score:     data.trust_score,
        model_score:     data.model_score,
        fact_score:      data.fact_score_used,
        risk:            getRisk(data.trust_score),   // derive UI risk from score
        // also pass through API risk fields for explanation/recommendation
        apiRisk:         data.risk,
        label:           data.label,
        confidence:      data.confidence,
        loaded_model:    data.loaded_model,
        fact_available:  data.fact_check_available,
        verdict:         data.verdict,
        issues:          data.issues,
        claims:          data.checked_claims,
        fact_check_error: data.fact_check_error,
      });
    } catch (err) {
      setApiError(err.message || "Could not reach the TruthLens API.");
    } finally {
      setLoading(false);
      setTimeout(() => setVisible(true), 60);
    }
  };

  const tiltCard = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const cx = (e.clientX - rect.left) / rect.width - 0.5;
    const cy = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ transform:`perspective(900px) rotateY(${cx * 12}deg) rotateX(${-cy * 12}deg) scale(1.015)`, boxShadow:`${cx*-20}px ${cy*-20}px 60px ${report?.risk?.color}22` });
  };
  const resetTilt = () => setTilt({ transform:"perspective(900px) rotateY(0deg) rotateX(0deg) scale(1)" });

  return (
    <div style={{ minHeight:"100vh", background:css.bg, color:css.text, fontFamily:"'DM Sans',sans-serif", transition:"background .4s ease,color .4s ease", position:"relative", overflow:"hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
        @keyframes pulse{0%,100%{opacity:.5;transform:scale(1)}50%{opacity:1;transform:scale(1.2)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:translateY(0)}}
        @keyframes scanH{0%{transform:translateY(0)}100%{transform:translateY(100%)}}
        @keyframes glowPulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.3)}}
        .f0{animation:fadeUp .65s cubic-bezier(.16,1,.3,1) both}
        .f1{animation:fadeUp .65s .09s cubic-bezier(.16,1,.3,1) both}
        .f2{animation:fadeUp .65s .18s cubic-bezier(.16,1,.3,1) both}
        .f3{animation:fadeUp .65s .27s cubic-bezier(.16,1,.3,1) both}
        .f4{animation:fadeUp .65s .36s cubic-bezier(.16,1,.3,1) both}
        .tl-input{width:100%;padding:.95rem 1.1rem;border-radius:8px;border:1px solid;font-family:'DM Sans',sans-serif;font-size:.9rem;outline:none;transition:all .3s;resize:none;}
        .tl-input:focus{box-shadow:0 0 0 3px rgba(136,212,204,.18);}
        .tl-btn{border:none;border-radius:8px;font-family:'DM Mono',monospace;font-size:.72rem;letter-spacing:3px;text-transform:uppercase;cursor:pointer;position:relative;overflow:hidden;transition:all .3s;padding:1rem 2.8rem;}
        .tl-btn::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.2),transparent);transform:translateX(-100%);transition:transform .5s;}
        .tl-btn:not(:disabled):hover::after{transform:translateX(100%);}
        .tl-btn:not(:disabled):hover{transform:translateY(-2px);}
        .metric-hover{transition:transform .2s ease,box-shadow .2s ease;}
        .metric-hover:hover{transform:translateY(-5px) scale(1.02);}
        ::-webkit-scrollbar{width:4px;}::-webkit-scrollbar-thumb{background:rgba(136,212,204,.2);border-radius:2px;}
      `}</style>

      {/* Background orbs */}
      <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:0}}>
        <div style={{position:"absolute",top:"-20%",right:"-12%",width:"700px",height:"700px",borderRadius:"50%",background:d?"radial-gradient(circle,rgba(136,212,204,0.045) 0%,transparent 70%)":"radial-gradient(circle,rgba(26,122,115,0.05) 0%,transparent 70%)"}}/>
        <div style={{position:"absolute",bottom:"-25%",left:"-10%",width:"600px",height:"600px",borderRadius:"50%",background:d?"radial-gradient(circle,rgba(220,200,160,0.04) 0%,transparent 70%)":"radial-gradient(circle,rgba(139,105,20,0.04) 0%,transparent 70%)"}}/>
      </div>

      <div style={{position:"relative",zIndex:1,maxWidth:"900px",margin:"0 auto",padding:"0 1.5rem 8rem"}}>

        {/* NAV */}
        <nav style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"1.4rem 0",borderBottom:`1px solid ${css.border}`,marginBottom:"0"}}>
          <div style={{display:"flex",alignItems:"center",gap:".6rem"}}>
            <div style={{width:"7px",height:"7px",borderRadius:"50%",background:css.teal,boxShadow:`0 0 10px ${css.teal}`,animation:"pulse 2s infinite"}}/>
            <span style={{fontFamily:"'DM Mono',monospace",fontSize:".62rem",letterSpacing:"3px",color:css.gold,textTransform:"uppercase"}}>TruthLens AI · v2.1</span>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:"1.5rem"}}>
            <span style={{fontFamily:"'DM Mono',monospace",fontSize:".58rem",letterSpacing:"2px",color:css.textMuted}}>DUAL-LAYER ANALYSIS</span>
            <button onClick={()=>setDark(!d)} style={{background:"none",border:`1px solid ${css.border}`,cursor:"pointer",padding:".4rem .9rem",borderRadius:"100px",color:css.gold,fontSize:".8rem",fontFamily:"'DM Mono',monospace",letterSpacing:"1px",transition:"all .3s"}}
              onMouseEnter={e=>e.currentTarget.style.borderColor=css.gold}
              onMouseLeave={e=>e.currentTarget.style.borderColor=css.border}>
              {d ? "☀ LIGHT" : "◑ DARK"}
            </button>
          </div>
        </nav>

        {/* HERO CANVAS */}
        <div style={{margin:"0 -1.5rem",borderBottom:`1px solid ${css.border}`}}>
          <MagnifyingGlassHero dark={d}/>
        </div>

        {/* STATS BAR */}
        <div style={{display:"flex",justifyContent:"center",gap:"3rem",padding:"2rem 0",borderBottom:`1px solid ${css.border}`,flexWrap:"wrap"}}>
          {[["RoBERTa v2","Classifier Engine"],["75% / 25%","Fact : Style Weight"],["Real-time","Fact Verification"]].map(([a,b],i)=>(
            <div key={i} style={{textAlign:"center"}}>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"1.45rem",fontWeight:300,color:css.gold,letterSpacing:"-0.5px"}}>{a}</div>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:".57rem",letterSpacing:"2px",color:css.textMuted,textTransform:"uppercase",marginTop:".2rem"}}>{b}</div>
            </div>
          ))}
        </div>

        {/* INPUT */}
        <section style={{padding:"2.8rem 0"}}>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:".6rem",letterSpacing:"3px",color:css.textMuted,textTransform:"uppercase",marginBottom:"1.6rem",display:"flex",alignItems:"center",gap:".8rem"}}>
            <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"1.1rem",fontStyle:"italic",color:css.gold,opacity:.7}}>01</span>
            <span>Content Input</span>
            <div style={{flex:1,height:"1px",background:`linear-gradient(90deg,${css.border},transparent)`}}/>
          </div>

          <div style={{display:"grid",gap:"1.1rem"}}>
            <div>
              <label style={{display:"block",fontFamily:"'DM Mono',monospace",fontSize:".6rem",letterSpacing:"2px",color:css.textMuted,textTransform:"uppercase",marginBottom:".55rem"}}>News Headline</label>
              <input className="tl-input" type="text" value={headline} onChange={e=>setHeadline(e.target.value)}
                placeholder="Enter headline for analysis..."
                style={{background:css.inputBg,borderColor:css.border,color:css.text}}/>
            </div>
            <div>
              <label style={{display:"block",fontFamily:"'DM Mono',monospace",fontSize:".6rem",letterSpacing:"2px",color:css.textMuted,textTransform:"uppercase",marginBottom:".55rem"}}>Article Body / Excerpt</label>
              <textarea className="tl-input" rows={6} value={body} onChange={e=>setBody(e.target.value)}
                placeholder="Paste article text here..."
                style={{background:css.inputBg,borderColor:css.border,color:css.text}}/>
            </div>

            <div style={{display:"flex",alignItems:"center",gap:"1.8rem",paddingTop:".3rem",flexWrap:"wrap"}}>
              <button className="tl-btn" onClick={analyze}
                disabled={loading||(headline+body).trim().length<5}
                style={{
                  background:loading?"rgba(136,212,204,0.12)":`linear-gradient(135deg,${css.gold},${d?"#A88040":"#9A6010"})`,
                  color:d?"#0D0E11":"#2A1400",
                  boxShadow:loading?"none":`0 8px 30px rgba(220,200,160,0.22)`,
                  opacity:(headline+body).trim().length<5?.4:1
                }}>
                {loading?"ANALYZING...":"ANALYZE CONTENT"}
              </button>

              {loading&&(
                <div style={{display:"flex",alignItems:"center",gap:".75rem"}}>
                  <div style={{width:"18px",height:"18px",border:`2px solid ${css.border}`,borderTopColor:css.teal,borderRadius:"50%",animation:"spin .7s linear infinite"}}/>
                  <div>
                    <div style={{fontFamily:"'DM Mono',monospace",fontSize:".62rem",letterSpacing:"2px",color:css.teal}}>PROCESSING</div>
                    <div style={{fontFamily:"'DM Mono',monospace",fontSize:".55rem",color:css.textMuted}}>Neural analysis running...</div>
                  </div>
                </div>
              )}

              {!loading&&(headline+body).length>0&&(
                <span style={{fontFamily:"'DM Mono',monospace",fontSize:".6rem",color:css.textMuted}}>
                  {(headline+body).length.toLocaleString()} chars
                </span>
              )}
            </div>

            {/* API Error Banner */}
            {apiError&&(
              <div style={{marginTop:"1.2rem",background:"rgba(229,62,62,0.07)",border:"1px solid rgba(229,62,62,0.28)",borderRadius:"8px",padding:"1rem 1.3rem",display:"flex",alignItems:"flex-start",gap:".8rem"}}>
                <span style={{color:"#E57373",fontSize:"1rem",flexShrink:0}}>⚠</span>
                <div>
                  <div style={{fontFamily:"'DM Mono',monospace",fontSize:".62rem",letterSpacing:"2px",color:"#E57373",marginBottom:".3rem"}}>API ERROR</div>
                  <div style={{fontSize:".83rem",color:css.textMuted,lineHeight:1.7}}>{apiError}</div>
                  <div style={{fontFamily:"'DM Mono',monospace",fontSize:".57rem",color:css.textMuted,marginTop:".4rem"}}>Make sure FastAPI is running: <span style={{color:css.teal}}>uvicorn app:app --reload</span></div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RESULTS */}
        {report&&visible&&(()=>{
          const risk=report.risk;
          return (
            <section style={{paddingBottom:"2rem"}}>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:".6rem",letterSpacing:"3px",color:css.textMuted,textTransform:"uppercase",marginBottom:"1.8rem",display:"flex",alignItems:"center",gap:".8rem"}}>
                <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"1.1rem",fontStyle:"italic",color:css.gold,opacity:.7}}>02</span>
                <span>Analysis Results</span>
                <div style={{flex:1,height:"1px",background:`linear-gradient(90deg,${css.border},transparent)`}}/>
              </div>

              {/* HERO SCORE CARD — 3D tiltable */}
              <div className="f0" ref={cardRef} onMouseMove={tiltCard} onMouseLeave={resetTilt}
                style={{
                  ...tilt,
                  background:d?`linear-gradient(145deg,#17191F,#12141A)`:`linear-gradient(145deg,#FFFFFF,#F0EDE6)`,
                  border:`1px solid ${risk.border}`,
                  borderRadius:"16px",padding:"2.4rem",marginBottom:"1.4rem",
                  boxShadow:`0 24px 80px ${risk.color}1A,0 0 0 1px ${risk.border}`,
                  transformStyle:"preserve-3d",willChange:"transform",
                  transition:"transform .15s ease",
                }}>

                {/* Top row: ring + main info */}
                <div style={{display:"flex",gap:"2.4rem",alignItems:"center",flexWrap:"wrap"}}>
                  <div style={{position:"relative",width:"140px",height:"140px",flexShrink:0}}>
                    <Ring score={report.trust_score} color={risk.color}/>
                    <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
                      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"2.7rem",fontWeight:300,color:risk.color,lineHeight:1,filter:`drop-shadow(0 0 14px ${risk.color})`}}>
                        <AnimatedNumber value={report.trust_score}/>
                      </div>
                      <div style={{fontFamily:"'DM Mono',monospace",fontSize:".52rem",color:css.textMuted,letterSpacing:"2px"}}>/100</div>
                    </div>
                  </div>

                  <div style={{flex:1,minWidth:"200px"}}>
                    <div style={{fontFamily:"'DM Mono',monospace",fontSize:".58rem",letterSpacing:"3px",color:css.textMuted,marginBottom:".45rem"}}>TRUST SCORE</div>
                    <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"clamp(1.5rem,3.5vw,2.3rem)",fontWeight:400,color:risk.color,marginBottom:"1.1rem",letterSpacing:"-.3px"}}>
                      {risk.icon} {risk.label}
                    </div>

                    {/* Progress bar */}
                    <div style={{background:"rgba(128,128,128,0.1)",borderRadius:"100px",height:"5px",marginBottom:"1.3rem",overflow:"visible",position:"relative"}}>
                      {[30,60].map(p=>(
                        <div key={p} style={{position:"absolute",left:`${p}%`,top:"-4px",bottom:"-4px",width:"1px",background:"rgba(128,128,128,0.25)",zIndex:1}}/>
                      ))}
                      <div style={{height:"100%",width:`${report.trust_score}%`,background:`linear-gradient(90deg,${risk.color}66,${risk.color})`,borderRadius:"100px",transition:"width 1.6s cubic-bezier(.16,1,.3,1)",position:"relative",boxShadow:`0 0 12px ${risk.color}`}}>
                        <div style={{position:"absolute",right:0,top:"-4px",width:"12px",height:"12px",borderRadius:"50%",background:risk.color,transform:"translateX(50%)",boxShadow:`0 0 12px ${risk.color}`}}/>
                      </div>
                    </div>

                    <div style={{display:"flex",gap:".55rem",flexWrap:"wrap"}}>
                      {[
                        {t:`${report.label} · ${(report.confidence*100).toFixed(0)}% conf.`,c:true},
                        {t:"RoBERTa v2.1",c:false},
                        {t:report.fact_available?"Fact-check ✓":"Style-only",c:false},
                      ].map(({t,c},i)=>(
                        <span key={i} style={{fontFamily:"'DM Mono',monospace",fontSize:".58rem",letterSpacing:"1px",color:c?risk.color:css.textMuted,background:c?risk.bg:css.inputBg,border:`1px solid ${c?risk.border:css.border}`,borderRadius:"4px",padding:".28rem .65rem"}}>{t}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Scale legend */}
                <div style={{marginTop:"1.6rem",paddingTop:"1.1rem",borderTop:`1px solid ${css.border}`,display:"flex",justifyContent:"space-around"}}>
                  {[["0–30","HIGH RISK","#E53E3E"],["31–60","MODERATE","#E8A838"],["61–100","CREDIBLE","#38B2AC"]].map(([range,lbl,col])=>(
                    <div key={lbl} style={{textAlign:"center"}}>
                      <div style={{fontFamily:"'DM Mono',monospace",fontSize:".6rem",color:col}}>{range}</div>
                      <div style={{fontFamily:"'DM Mono',monospace",fontSize:".52rem",color:css.textMuted,marginTop:".15rem"}}>{lbl}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* METRICS */}
              <div className="f1" style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"1rem",marginBottom:"1.4rem"}}>
                {[
                  {label:"FACT-CHECK",value:report.fact_score,sub:"75% weight",color:css.teal},
                  {label:"CLASSIFIER",value:report.model_score,sub:"25% weight",color:css.gold},
                  {label:"COMPOSITE",value:report.trust_score,sub:"Final score",color:risk.color,hl:true},
                ].map((m,i)=>(
                  <div key={i} className="metric-hover" style={{background:m.hl?risk.bg:css.inputBg,border:`1px solid ${m.hl?risk.border:css.border}`,borderRadius:"10px",padding:"1.2rem",textAlign:"center",boxShadow:m.hl?`0 0 30px ${risk.color}11`:"none"}}>
                    <div style={{fontFamily:"'DM Mono',monospace",fontSize:".55rem",letterSpacing:"2px",color:css.textMuted,marginBottom:".55rem"}}>{m.label}</div>
                    <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"2.5rem",fontWeight:300,color:m.color,filter:`drop-shadow(0 0 8px ${m.color}66)`}}>{m.value}</div>
                    <div style={{fontFamily:"'DM Mono',monospace",fontSize:".55rem",color:css.textMuted,marginTop:".25rem"}}>{m.sub}</div>
                  </div>
                ))}
              </div>

              {/* FACT CHECK */}
              <div className="f2" style={{marginBottom:"1.4rem"}}>
                <div style={{fontFamily:"'DM Mono',monospace",fontSize:".57rem",letterSpacing:"3px",color:css.textMuted,textTransform:"uppercase",marginBottom:".65rem"}}>Factual Verification Layer</div>
                {!report.fact_available?(
                  <div style={{background:css.inputBg,border:`1px solid ${css.border}`,borderRadius:"8px",padding:"1.2rem 1.5rem"}}>
                    <div style={{fontFamily:"'DM Mono',monospace",fontSize:".62rem",color:css.textMuted,marginBottom:".45rem"}}>ℹ UNAVAILABLE — Style analysis only</div>
                    <p style={{fontSize:".83rem",color:css.textMuted,lineHeight:1.8}}>Score compressed to 20–80 range to reflect epistemic uncertainty.</p>
                  </div>
                ):report.issues.length>0?(
                  <div style={{background:"rgba(229,62,62,0.05)",border:"1px solid rgba(229,62,62,0.22)",borderRadius:"8px",padding:"1.2rem 1.5rem"}}>
                    <div style={{fontFamily:"'DM Mono',monospace",fontSize:".62rem",color:"#E57373",marginBottom:".65rem"}}>⚠ ISSUES DETECTED — {report.verdict}</div>
                    {report.issues.map((is,i)=>(
                      <div key={i} style={{fontSize:".82rem",color:"#D1A0A0",borderLeft:"2px solid rgba(229,62,62,0.3)",paddingLeft:".75rem",marginBottom:".35rem",lineHeight:1.75}}>{is}</div>
                    ))}
                  </div>
                ):(
                  <div style={{background:"rgba(56,178,172,0.05)",border:"1px solid rgba(56,178,172,0.22)",borderRadius:"8px",padding:"1.2rem 1.5rem"}}>
                    <div style={{fontFamily:"'DM Mono',monospace",fontSize:".62rem",color:css.teal,marginBottom:".65rem"}}>✦ CLEAN — {report.verdict}</div>
                    {report.claims.map((c,i)=>(
                      <div key={i} style={{fontSize:".82rem",color:d?"rgba(136,212,204,0.7)":"rgba(26,122,115,0.8)",borderLeft:"2px solid rgba(56,178,172,0.28)",paddingLeft:".75rem",marginBottom:".35rem",lineHeight:1.75}}>{c}</div>
                    ))}
                  </div>
                )}
              </div>

              {/* EXPLANATION */}
              <div className="f3" style={{display:"grid",gap:"1rem",marginBottom:"1.4rem"}}>
                {[
                  {label:"ANALYSIS SUMMARY",text: report.apiRisk?.explanation || risk.explanation,accent:risk.color},
                  {label:"METHODOLOGY",text:"TruthLens employs a dual-layer framework. The factual verification layer (75%) cross-references claims against indexed sources. The classifier layer (25%) detects stylistic patterns associated with unreliable content. Factual accuracy dominates to counteract dataset bias on niche and specialized topics.",accent:css.teal},
                ].map((b,i)=>(
                  <div key={i} style={{background:css.inputBg,border:`1px solid ${css.border}`,borderLeft:`3px solid ${b.accent}`,borderRadius:"6px",padding:"1.3rem 1.5rem"}}>
                    <div style={{fontFamily:"'DM Mono',monospace",fontSize:".56rem",letterSpacing:"3px",color:css.textMuted,marginBottom:".55rem"}}>{b.label}</div>
                    <p style={{fontSize:".86rem",lineHeight:1.9,color:d?"#B8B4AC":"#4A3820"}}>{b.text}</p>
                  </div>
                ))}
              </div>

              {/* RECOMMENDATION */}
              <div className="f4" style={{background:risk.bg,border:`1px solid ${risk.border}`,borderRadius:"10px",padding:"1.4rem 1.6rem",position:"relative",overflow:"hidden"}}>
                <div style={{position:"absolute",top:"-40px",right:"-40px",width:"150px",height:"150px",borderRadius:"50%",background:risk.color,opacity:.04}}/>
                <div style={{position:"absolute",bottom:"-20px",left:"-20px",width:"100px",height:"100px",borderRadius:"50%",background:risk.color,opacity:.03}}/>
                <div style={{fontFamily:"'DM Mono',monospace",fontSize:".57rem",letterSpacing:"3px",color:risk.color,marginBottom:".6rem"}}>◈ RECOMMENDED ACTION</div>
                <p style={{fontSize:".87rem",lineHeight:1.9,color:d?"#D4CFC7":"#3D2800",position:"relative"}}>{report.apiRisk?.recommendation || risk.recommendation}</p>
              </div>
            </section>
          );
        })()}

        {/* FOOTER */}
        <footer style={{paddingTop:"2rem",borderTop:`1px solid ${css.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:"1rem"}}>
          <div style={{fontFamily:"'DM Mono',monospace",fontSize:".58rem",color:css.textMuted,lineHeight:2}}>
            <div>TRUTHLENS AI · SUPPLEMENTARY AID ONLY</div>
            <div>VERIFY IMPORTANT CLAIMS WITH PRIMARY SOURCES</div>
          </div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"1.1rem",fontStyle:"italic",color:css.textMuted}}>
            Truth demands scrutiny.
          </div>
        </footer>

      </div>
    </div>
  );
}
