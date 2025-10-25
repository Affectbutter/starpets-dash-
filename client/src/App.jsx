import { useEffect, useMemo, useRef, useState } from "react";

/** ---------- Theme ---------- **/
const ROSE = "#b76e79";
const GOLD = "#d4af37";
const GOLD_SOFT = "#ead9a8";
const BLUSH = "#f6e9e6";
const INK = "#3b2f2f";

/** ---------- Helpers ---------- **/
function cents(n) { return n == null ? "—" : `$${(n / 100).toFixed(2)}`; }
function dollarsToCents(input) {
  if (input == null || input === "") return null;
  const n = Number(String(input).replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}
function encodePrefill(obj) {
  try { return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))); }
  catch { return ""; }
}
function buildPrefillUrl(url, payload) {
  const u = new URL(url);
  u.hash = `prefill=${encodePrefill(payload)}`;
  return u.toString();
}
function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || `item_${Math.random().toString(36).slice(2, 8)}`;
}
/** Audio helper */
function hzToBin(hz, sampleRate, fftSize) {
  return Math.max(0, Math.min(Math.round((hz / sampleRate) * fftSize), fftSize - 1));
}

/** ---------- Tiny chimes ---------- **/
function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = 880;
    o.connect(g); g.connect(ctx.destination);
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.start(t); o.stop(t + 0.4);
  } catch {}
}
function playPurchaseChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o1 = ctx.createOscillator(), g1 = ctx.createGain();
    const o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o1.type = "sine"; o2.type = "sine";
    o1.frequency.value = 740; o2.frequency.value = 988;
    o1.connect(g1); g1.connect(ctx.destination);
    o2.connect(g2); g2.connect(ctx.destination);
    const t = ctx.currentTime;
    g1.gain.setValueAtTime(0.0001, t);
    g2.gain.setValueAtTime(0.0001, t);
    g1.gain.exponentialRampToValueAtTime(0.22, t + 0.04);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    g2.gain.setValueAtTime(0.0001, t + 0.12);
    g2.gain.exponentialRampToValueAtTime(0.22, t + 0.16);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    o1.start(t); o1.stop(t + 0.25);
    o2.start(t + 0.12); o2.stop(t + 0.4);
  } catch {}
}

/** ---------- UI Primitives ---------- **/
function Card({ title, subtitle, children, right }) {
  return (
    <section
      style={{
        background: "white",
        borderRadius: 20,
        boxShadow: "0 6px 24px rgba(0,0,0,0.06)",
        border: `1px solid ${GOLD_SOFT}`,
        overflow: "hidden",
        marginBottom: 16,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "14px 18px",
          background: "linear-gradient(180deg, rgba(212,175,55,0.08) 0%, rgba(255,255,255,0) 100%)",
          borderBottom: `1px solid ${GOLD_SOFT}`,
        }}
      >
        <div
          style={{
            width: 8, height: 28, borderRadius: 6,
            background: `linear-gradient(180deg, ${GOLD}, ${ROSE})`,
          }}
        />
        <div style={{ flex: 1 }}>
          <div style={{ color: INK, fontWeight: 700, fontSize: 18 }}>{title}</div>
          {subtitle ? (
            <div style={{ color: "#927c7c", fontSize: 12, marginTop: 2 }}>{subtitle}</div>
          ) : null}
        </div>
        {right}
      </div>
      <div style={{ padding: 18 }}>{children}</div>
    </section>
  );
}

function PillButton({ children, onClick, disabled, tone = "rose", title }) {
  const styles = useMemo(() => {
    const base = {
      borderRadius: 14, padding: "8px 14px", fontWeight: 600, fontSize: 13,
      border: "1px solid", cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.55 : 1, background: "white",
      transition: "transform 120ms ease, box-shadow 120ms ease",
    };
    if (tone === "gold") {
      return {
        ...base, color: INK, borderColor: GOLD_SOFT,
        background: "linear-gradient(180deg, rgba(212,175,55,0.18) 0%, rgba(212,175,55,0.08) 100%)",
      };
    }
    if (tone === "danger") return { ...base, color: "#9a3f3f", borderColor: "#f3c7c7" };
    return { ...base, color: ROSE, borderColor: GOLD_SOFT };
  }, [disabled, tone]);

  return (
    <button
      title={title}
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      style={styles}
      onMouseDown={(e) => (e.currentTarget.style.transform = "translateY(1px)")}
      onMouseUp={(e) => (e.currentTarget.style.transform = "")}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "")}
    >
      {children}
    </button>
  );
}

function ButteredToastIcon({ size = 18 }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 64 64" aria-hidden
      style={{ display: "inline-block", verticalAlign: "text-bottom", marginRight: 6 }}
    >
      <path d="M12 22c0-7 7-12 20-12s20 5 20 12v26c0 4-3 7-7 7H19c-4 0-7-3-7-7V22z"
            fill="#f1d4a8" stroke="#b3834a" strokeWidth="2" />
      <path d="M14 22c0-5.5 6-9 18-9s18 3.5 18 9v26c0 2.8-2.2 5-5 5H19c-2.8 0-5-2.2-5-5V22z"
            fill="none" stroke="#b3834a" strokeWidth="2" />
      <rect x="26" y="30" width="12" height="10" rx="2"
            fill="#ffd84d" stroke="#e0b12c" strokeWidth="2" />
    </svg>
  );
}

/** ---------- Toasts ---------- **/
function Toast({ toast, onClose }) {
  const isPurchase = toast.kind === "purchase";
  return (
    <div
      style={{
        minWidth: 280, maxWidth: 380, background: "white",
        border: `1px solid ${GOLD_SOFT}`,
        borderLeft: `6px solid ${isPurchase ? ROSE : GOLD}`,
        borderRadius: 14, boxShadow: "0 10px 26px rgba(0,0,0,0.12)",
        padding: "12px 14px", marginTop: 10, transform: "translateY(0)",
        animation: "sp-slide-in 220ms ease",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        {isPurchase ? <ButteredToastIcon size={20} /> : null}
        <div style={{ fontWeight: 800, color: INK }}>
          {isPurchase ? "Purchase recorded!" : `Target hit • ${toast.name}`}
        </div>
      </div>
      <div style={{ color: "#7c6565", fontSize: 13 }}>
        {isPurchase ? <>Nice work — that one’s <b>buttered</b>. 🧈</> :
          <>Current {cents(toast.currentCents)} ≤ Target {cents(toast.targetCents)}</>}
      </div>
      <div style={{ marginTop: 10 }}>
        <PillButton tone="rose" onClick={onClose}>Dismiss</PillButton>
      </div>
      <style>{`
        @keyframes sp-slide-in {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
function ToastHost({ toasts, dismiss }) {
  return (
    <div
      style={{
        position: "fixed", right: 16, bottom: 16, zIndex: 9999,
        display: "flex", flexDirection: "column", alignItems: "flex-end",
      }}
    >
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onClose={() => dismiss(t.id)} />
      ))}
    </div>
  );
}

/** ---------- App ---------- **/
export default function App() {
  // Settings (persisted)
  const [pollMs, setPollMs] = useState(() => {
    const saved = Number(localStorage.getItem("sp_poll_ms"));
    return Number.isFinite(saved) && saved >= 5000 ? saved : 20000;
  });
  useEffect(() => { localStorage.setItem("sp_poll_ms", String(pollMs)); }, [pollMs]);

  const [robloxUser, setRobloxUser] = useState(localStorage.getItem("sp_user_roblox") || "");
  const [email, setEmail] = useState(localStorage.getItem("sp_user_email") || "");
  const [quantity, setQuantity] = useState(localStorage.getItem("sp_user_qty") || "1");
  useEffect(() => { localStorage.setItem("sp_user_roblox", robloxUser); }, [robloxUser]);
  useEffect(() => { localStorage.setItem("sp_user_email", email); }, [email]);
  useEffect(() => { localStorage.setItem("sp_user_qty", quantity); }, [quantity]);

  // Watchlist
  const [rows, setRows] = useState(() => {
    const saved = localStorage.getItem("sp_items");
    if (saved) { try { const p = JSON.parse(saved); if (Array.isArray(p)) return p; } catch {} }
    return [{
      id: "kitty_bat",
      name: "Kitty Bat",
      url: "https://starpets.pw/shop/pet/kitty_bat/153598",
      targetCents: 12,
      currentCents: null,
      lastCheckAt: null,
      error: null,
    }];
  });
  useEffect(() => { localStorage.setItem("sp_items", JSON.stringify(rows)); }, [rows]);

  // Completed purchases
  const [completedCount, setCompletedCount] = useState(() => {
    const saved = Number(localStorage.getItem("sp_completed_count"));
    return Number.isFinite(saved) && saved >= 0 ? saved : 0;
  });
  useEffect(() => { localStorage.setItem("sp_completed_count", String(completedCount)); }, [completedCount]);

  // Auto-open machinery
  const [armed, setArmed] = useState({});   // id -> bool
  const tabRef = useRef({});                // id -> Window | null
  const triggeredRef = useRef({});          // id -> bool

  // Toasts
  const [toasts, setToasts] = useState([]);
  const notifiedRef = useRef({});
  function pushToast(t) { setToasts((curr) => [...curr, t]); setTimeout(() => dismissToast(t.id), 6000); }
  function dismissToast(id) { setToasts((curr) => curr.filter((t) => t.id !== id)); }

  // Audio Trigger State
  const [audioTriggerOn, setAudioTriggerOn] = useState(false);
  const [audioTargetHz, setAudioTargetHz] = useState(1000);
  const [audioHoldMs, setAudioHoldMs] = useState(200);
  const [audioThresholdDb, setAudioThresholdDb] = useState(-50);
  const lastMacroAtRef = useRef(0);

  // Price polling
  useEffect(() => {
    let cancel = false, timer;
    async function pollOnce() {
      const next = await Promise.all(rows.map(async (it) => {
        try {
          const r = await fetch(`/api/price?url=${encodeURIComponent(it.url)}`);
          const data = await r.json();
          if (!data.ok) throw new Error(data.error || "Fetch failed");
          const priceCents = typeof data.price === "number" ? Math.round(data.price * 100) : null;
          return { ...it, currentCents: priceCents, lastCheckAt: new Date().toISOString(), error: null };
        } catch (e) {
          return { ...it, error: e.message || "error", lastCheckAt: new Date().toISOString() };
        }
      }));
      if (!cancel) setRows(next);
    }
    pollOnce();
    timer = setInterval(pollOnce, pollMs);
    return () => { cancel = true; clearInterval(timer); };
  }, [pollMs, rows.length]);

  // Navigate armed tab when at/below target + Toast
  useEffect(() => {
    rows.forEach((it) => {
      const atTarget = it.currentCents != null && it.targetCents != null && it.currentCents <= it.targetCents;

      // Toast on first enter
      if (atTarget && !notifiedRef.current[it.id]) {
        notifiedRef.current[it.id] = true;
        playChime();
        const tid = `t_${it.id}_${Date.now()}`;
        pushToast({ id: tid, kind: "target", itemId: it.id, name: it.name, currentCents: it.currentCents, targetCents: it.targetCents });
      } else if (!atTarget && notifiedRef.current[it.id]) {
        notifiedRef.current[it.id] = false;
      }

      // Auto-open if armed
      if (!atTarget || !armed[it.id] || triggeredRef.current[it.id]) return;

      const prefill = {
        itemId: it.id,
        buyButtonSel: "button.fast-buy, .fast-buy, [data-action='fast-buy'], [data-qa='fast-buy']",
        fields: [
          { label: "Roblox Username", value: robloxUser || "" },
          { label: "Email", value: email || "" },
          { label: "Quantity", value: quantity || "1" },
        ],
        notes: { item: it.name, sku: it.id },
      };
      const href = buildPrefillUrl(it.url, prefill);
      const target = `sp_auto_${it.id}`;
      const w = tabRef.current[it.id];

      try {
        if (w && !w.closed) {
          w.location.href = href;
          try { w.focus(); } catch {}
        } else {
          window.open(href, target); // keep opener for postMessage
        }
        triggeredRef.current[it.id] = true;
      } catch {
        window.open(href, target);
        triggeredRef.current[it.id] = true;
      }
    });
  }, [rows, armed, robloxUser, email, quantity]);

  // Arm / Disarm
  function arm(it) {
    const target = `sp_auto_${it.id}`;
    const link = document.createElement("a");
    link.href = "about:blank"; link.target = target; // keep opener
    document.body.appendChild(link); link.click(); link.remove();

    let w = null; try { w = window.open("", target); } catch {}
    tabRef.current[it.id] = w && !w.closed ? w : null;
    triggeredRef.current[it.id] = false;
    setArmed((a) => ({ ...a, [it.id]: true }));
  }
  function disarm(it) {
    try { tabRef.current[it.id]?.close(); } catch {}
    tabRef.current[it.id] = null;
    triggeredRef.current[it.id] = false;
    setArmed((a) => ({ ...a, [it.id]: false }));
  }

  // Manual open
  function manualBuy(it, atTarget) {
    if (!atTarget) return;
    const prefill = {
      itemId: it.id,
      buyButtonSel: "button.fast-buy, .fast-buy, [data-action='fast-buy'], [data-qa='fast-buy']",
      fields: [
        { label: "Roblox Username", value: robloxUser || "" },
        { label: "Email", value: email || "" },
        { label: "Quantity", value: quantity || "1" },
      ],
      notes: { item: it.name, sku: it.id },
    };
    const href = buildPrefillUrl(it.url, prefill);
    window.open(href, "_blank"); // keep opener
  }

  // Re-arm after purchase (message from product tab)
  useEffect(() => {
    function onMsg(e) {
      const data = e.data || {};
      if (data.type === "sp_purchase_complete") {
        const id = data.itemId || "unknown";
        try { tabRef.current[id]?.close(); } catch {}
        const target = `sp_auto_${id}`;
        const link = document.createElement("a");
        link.href = "about:blank"; link.target = target;
        document.body.appendChild(link); link.click(); link.remove();
        let w = null; try { w = window.open("", target); } catch {}
        tabRef.current[id] = w && !w.closed ? w : null;
        triggeredRef.current[id] = false;
        setArmed((a) => ({ ...a, [id]: true }));

        setCompletedCount((n) => n + 1);
        playPurchaseChime();
        const item = rows.find(r => r.id === id);
        const name = item?.name || id;
        const tid = `p_${id}_${Date.now()}`;
        pushToast({ id: tid, kind: "purchase", itemId: id, name });
      }
    }
    window.addEventListener("message", onMsg);
    let bc;
    try { bc = new BroadcastChannel("sp_channel"); bc.onmessage = (ev) => onMsg({ data: ev.data }); } catch {}
    return () => {
      window.removeEventListener("message", onMsg);
      try { bc && bc.close(); } catch {}
    };
  }, [rows]);

  // Add / Remove items
  const [newName, setNewName] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newTarget, setNewTarget] = useState("0.12");
  function addItem(e) {
    e.preventDefault();
    const name = newName.trim(), url = newUrl.trim(), tc = dollarsToCents(newTarget);
    if (!name || !url || tc == null) return alert("Enter Name, URL, and a valid Target (e.g., 0.12).");
    let id = "";
    try {
      const u = new URL(url);
      const parts = u.pathname.split("/").filter(Boolean);
      id = parts.slice(-2).join("_") || parts.at(-1) || slugify(name);
    } catch {
      id = slugify(name);
    }
    if (rows.some((r) => r.id === id)) return alert("That item already exists.");
    setRows((curr) => [...curr, { id, name, url, targetCents: tc, currentCents: null, lastCheckAt: null, error: null }]);
    setNewName(""); setNewUrl(""); setNewTarget("0.12");
  }
  function removeItem(row) {
    disarm(row);
    setRows((curr) => curr.filter((r) => r.id !== row.id));
    setArmed((a) => { const c = { ...a }; delete c[row.id]; return c; });
    notifiedRef.current[row.id] = false;
  }
  function updateTarget(row, dollars) {
    const tc = dollarsToCents(dollars);
    setRows((curr) => curr.map((r) => r.id === row.id ? { ...r, targetCents: tc == null ? r.targetCents : tc } : r));
  }

  // Tell a tab to begin the buy sequence
  function tellTabToBuyWin(win, payload) {
    try { win.postMessage({ type: "sp_go", ...payload }, "*"); } catch {}
  }

  // SINGLE-TAB-ONLY: Audio macro to trigger buy flow
  function runMacroFromAudio() {
    const now = Date.now();
    if (now - lastMacroAtRef.current < 1500) return; // debounce
    lastMacroAtRef.current = now;

    const hitters = rows.filter(
      (it) => it.currentCents != null && it.targetCents != null && it.currentCents <= it.targetCents
    );

    if (hitters.length === 0) {
      playChime();
      const tid = `audio_nohit_${now}`;
      pushToast({ id: tid, kind: "target", itemId: "none", name: "No items at target", currentCents: null, targetCents: null });
      return;
    }

    hitters.forEach((it) => {
      const target = `sp_auto_${it.id}`;
      let w = null;
      try { w = window.open("", target); } catch {}

      if (!w || w.closed) {
        const prefill = {
          itemId: it.id,
          buyButtonSel: "button.fast-buy, .fast-buy, [data-action='fast-buy'], [data-qa='fast-buy']",
          fields: [
            { label: "Roblox Username", value: robloxUser || "" },
            { label: "Email", value: email || "" },
            { label: "Quantity", value: quantity || "1" },
          ],
          auto: true,
        };
        const href = buildPrefillUrl(it.url, prefill);
        w = window.open(href, target);
        tabRef.current[it.id] = w && !w.closed ? w : null;
        setArmed((a) => ({ ...a, [it.id]: true }));
        triggeredRef.current[it.id] = false;
      }

      tellTabToBuyWin(w, { itemId: it.id });
    });

    playChime();
  }

  // Audio cue listener (tone)
  useEffect(() => {
    if (!audioTriggerOn) return;

    let active = true;
    let ctx, analyser, data, stream, rafId;
    let enterTime = 0;
    const FFT = 2048;
    const CHECK_MS = 50;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });

        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const source = ctx.createMediaStreamSource(stream);
        analyser = ctx.createAnalyser();
        analyser.fftSize = FFT;
        analyser.smoothingTimeConstant = 0.8;
        source.connect(analyser);
        data = new Float32Array(analyser.frequencyBinCount);

        let lastCheck = performance.now();
        const tick = (t) => {
          if (!active) return;
          rafId = requestAnimationFrame(tick);
          if (t - lastCheck < CHECK_MS) return;
          lastCheck = t;

          analyser.getFloatFrequencyData(data);
          const bin = hzToBin(audioTargetHz, ctx.sampleRate, analyser.fftSize);
          const spread = 2;
          let peak = -120;
          for (let b = Math.max(0, bin - spread); b <= Math.min(data.length - 1, bin + spread); b++) {
            if (data[b] > peak) peak = data[b];
          }

          if (peak >= audioThresholdDb) {
            if (enterTime === 0) enterTime = t;
            const held = t - enterTime;
            if (held >= audioHoldMs) { enterTime = 0; runMacroFromAudio(); }
          } else {
            enterTime = 0;
          }
        };

        rafId = requestAnimationFrame(tick);
      } catch (err) {
        console.error("Audio trigger error:", err);
        const tid = `audio_err_${Date.now()}`;
        pushToast({ id: tid, kind: "target", itemId: "audio", name: "Mic not available / blocked", currentCents: null, targetCents: null });
        setAudioTriggerOn(false);
      }
    })();

    return () => {
      active = false;
      try { rafId && cancelAnimationFrame(rafId); } catch {}
      try { stream && stream.getTracks().forEach(tr => tr.stop()); } catch {}
      try { ctx && ctx.close(); } catch {}
    };
  }, [audioTriggerOn, audioTargetHz, audioHoldMs, audioThresholdDb, rows]);

  /** ---------- Render ---------- **/
  return (
    <div style={{ minHeight: "100vh", background: BLUSH }}>
      <div style={{ maxWidth: 1080, margin: "0 auto", padding: "28px 18px" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              aria-hidden
              style={{
                width: 42, height: 42, borderRadius: 12,
                background: `linear-gradient(135deg, ${ROSE}, ${GOLD})`,
                boxShadow: "0 4px 14px rgba(0,0,0,0.12)",
              }}
            />
            <div>
              <div style={{ color: INK, fontWeight: 800, fontSize: 22 }}>
                StarPets Manual Buy — <span style={{ color: ROSE }}>Rose</span>/<span style={{ color: GOLD }}>Gold</span>
              </div>
              <div style={{ color: "#7c6565", fontSize: 12 }}>
                Arm once → auto-open on target → Enter on Fast Buy → Enter on Yes Buy → auto re-arm.
              </div>
            </div>
          </div>

          {/* Completed Purchases Counter + GIF */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              title="Completed purchases"
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                background: "white", border: `1px solid ${GOLD_SOFT}`,
                borderRadius: 999, padding: "6px 12px",
                boxShadow: "0 4px 14px rgba(0,0,0,0.06)",
              }}
            >
              <ButteredToastIcon size={18} />
              <span style={{ color: INK, fontWeight: 800 }}>{completedCount}</span>
            </div>
            <img
              src="https://static.wikia.nocookie.net/adoptme/images/c/c5/BDCAS.gif/revision/latest?cb=20240421004153"
              alt="Bat Dragon Cash Stack"
              style={{ width: 100, height: "auto", borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.15)" }}
            />
          </div>
        </div>

        {/* Settings */}
        <Card
          title="Settings"
          subtitle="Polling, identity, quantity, and audio trigger"
          right={<div style={{ fontSize: 12, color: "#8b7878" }}>Checking every <b>{Math.round(pollMs / 1000)}s</b></div>}
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Check rate</label>
              <select
                value={pollMs}
                onChange={(e) => setPollMs(Number(e.target.value))}
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }}
              >
                <option value={5000}>Every 5 seconds</option>
                <option value={10000}>Every 10 seconds</option>
                <option value={20000}>Every 20 seconds</option>
                <option value={30000}>Every 30 seconds</option>
                <option value={60000}>Every 60 seconds</option>
              </select>
            </div>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Roblox Username</label>
              <input value={robloxUser} onChange={(e) => setRobloxUser(e.target.value)} placeholder="YourRobloxUsername"
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }} />
            </div>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Email</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }} />
            </div>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Quantity</label>
              <input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="1"
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }} />
            </div>

            {/* Debug + Audio controls */}
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Debug</label>
              <div style={{ marginTop: 6 }}>
                <PillButton tone="gold" onClick={() => { runMacroFromAudio(); }}>▶️ Test Macro (no audio)</PillButton>
              </div>
            </div>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Audio Trigger</label>
              <div style={{ marginTop: 6 }}>
                <PillButton tone={audioTriggerOn ? "gold" : "rose"} onClick={() => setAudioTriggerOn(v => !v)}>
                  {audioTriggerOn ? "🟢 Listening (mic)" : "⚪ Turn On"}
                </PillButton>
              </div>
            </div>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Target frequency (Hz)</label>
              <input type="number" min={100} max={5000} step={10} value={audioTargetHz}
                onChange={(e) => setAudioTargetHz(Number(e.target.value) || 1000)}
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }} />
            </div>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Hold time (ms)</label>
              <input type="number" min={50} max={2000} step={10} value={audioHoldMs}
                onChange={(e) => setAudioHoldMs(Number(e.target.value) || 200)}
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }} />
            </div>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Threshold (dB)</label>
              <input type="number" min={-100} max={-10} step={1} value={audioThresholdDb}
                onChange={(e) => setAudioThresholdDb(Number(e.target.value) ?? -50)}
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }} />
              <div style={{ color: "#8b7878", fontSize: 11, marginTop: 4 }}>
                Raise toward -40 for more sensitivity; lower toward -70 to avoid false triggers.
              </div>
            </div>
          </div>
        </Card>

        {/* Add Item */}
        <Card title="Add a pet to watch" subtitle="Paste a StarPets product URL and set a target">
          <form onSubmit={(e) => { e.preventDefault(); addItem(e); }}
            style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1fr auto", gap: 12 }}
          >
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Name (e.g., Kitty Bat)"
              style={{ padding: "10px 12px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }} required />
            <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="https://starpets.pw/shop/pet/.../..."
              style={{ padding: "10px 12px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }} required />
            <input value={newTarget} onChange={(e) => setNewTarget(e.target.value)} placeholder="0.12"
              style={{ padding: "10px 12px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }} required />
            <PillButton tone="gold" title="Add this item" onClick={addItem}>➕ Add</PillButton>
          </form>
        </Card>

        {/* Watchlist */}
        <Card
          title="Watchlist"
          subtitle="Arm items to pre-open a blank tab; it will auto-navigate when price ≤ target"
          right={<div style={{ color: "#8b7878", fontSize: 12 }}>{rows.length} item(s)</div>}
        >
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {["Name", "Current", "Target", "Status", "Auto-Open", "Manual", "Remove"].map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "10px 8px", color: "#7c6565", fontSize: 12, borderBottom: `1px dashed ${GOLD_SOFT}` }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((it) => {
                  const atTarget = it.currentCents != null && it.targetCents != null && it.currentCents <= it.targetCents;
                  const isArmed = !!armed[it.id];
                  return (
                    <tr key={it.id}
                      style={{ background: atTarget ? "rgba(212,175,55,0.06)" : "transparent", borderBottom: `1px dashed ${GOLD_SOFT}` }}
                    >
                      <td style={{ padding: "10px 8px" }}>
                        <div style={{ fontWeight: 600, color: INK }}>{it.name}</div>
                        <a href={it.url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: ROSE }}>open product ↗</a>
                      </td>
                      <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                        {it.error ? <span style={{ color: "#9a3f3f" }}>error</span> :
                         it.currentCents == null ? "—" :
                         <span style={{ color: INK, fontWeight: 600 }}>{cents(it.currentCents)}</span>}
                        {it.lastCheckAt ? (
                          <span style={{ color: "#8b7878", fontSize: 11, marginLeft: 8 }}>
                            {new Date(it.lastCheckAt).toLocaleTimeString()}
                          </span>
                        ) : null}
                      </td>
                      <td style={{ padding: "10px 8px" }}>
                        <input
                          defaultValue={(it.targetCents ?? 0) / 100}
                          onBlur={(e) => updateTarget(it, e.target.value)}
                          title="Edit target price in dollars"
                          style={{ width: 88, padding: "8px 10px", borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK }}
                        />
                      </td>
                      <td style={{ padding: "10px 8px" }}>
                        {atTarget ? <span style={{ color: ROSE, fontWeight: 700 }}>✅ at / below</span> : "—"}
                      </td>
                      <td style={{ padding: "10px 8px" }}>
                        {isArmed ? (
                          <PillButton onClick={() => disarm(it)}>Disarm</PillButton>
                        ) : (
                          <PillButton tone="gold" onClick={() => arm(it)}>Arm</PillButton>
                        )}
                      </td>
                      <td style={{ padding: "10px 8px" }}>
                        <PillButton disabled={!atTarget} title={atTarget ? "Open with prefill" : "Activates when price ≤ target"} onClick={() => manualBuy(it, atTarget)}>
                          Buy (prefill)
                        </PillButton>
                      </td>
                      <td style={{ padding: "10px 8px" }}>
                        <PillButton tone="danger" onClick={() => removeItem(it)}>🗑 Remove</PillButton>
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr><td colSpan={7} style={{ padding: 20, textAlign: "center", color: "#8b7878" }}>No items yet — add one above.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Footer note */}
        <div style={{ textAlign: "center", color: "#8b7878", fontSize: 12, marginTop: 8 }}>
          Built for manual confirmation with audio assist.
        </div>
      </div>

      {/* Toasts */}
      <ToastHost toasts={toasts} dismiss={dismissToast} />
    </div>
  );
}
