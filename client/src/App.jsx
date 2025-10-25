import { useEffect, useMemo, useRef, useState } from "react";

/** ---------- Theme ---------- **/
const ROSE = "#b76e79";      // rose gold (primary)
const GOLD = "#d4af37";      // gold accent
const GOLD_SOFT = "#ead9a8"; // soft gold border
const BLUSH = "#f6e9e6";     // blush surface
const INK = "#3b2f2f";       // near-black for text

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
  u.hash = `prefill=${encodePrefill(payload)}`; // userscript reads this
  return u.toString();
}
function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || `item_${Math.random().toString(36).slice(2, 8)}`;
}
function fmtTime(ts) {
  try { return new Date(ts).toLocaleString(); } catch { return ""; }
}

/** ---------- Tiny chimes (optional) ---------- **/
function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = 880; // A5
    o.connect(g); g.connect(ctx.destination);
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.25, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    o.start(now);
    o.stop(now + 0.4);
  } catch {}
}
function playPurchaseChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o1 = ctx.createOscillator(), g1 = ctx.createGain();
    const o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o1.type = "sine"; o2.type = "sine";
    o1.frequency.value = 740; // F#5
    o2.frequency.value = 988; // B5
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
          background:
            "linear-gradient(180deg, rgba(212,175,55,0.08) 0%, rgba(255,255,255,0) 100%)",
          borderBottom: `1px solid ${GOLD_SOFT}`,
        }}
      >
        <div
          style={{
            width: 8,
            height: 28,
            borderRadius: 6,
            background: `linear-gradient(180deg, ${GOLD}, ${ROSE})`,
          }}
        />
        <div style={{ flex: 1 }}>
          <div style={{ color: INK, fontWeight: 700, fontSize: 18 }}>{title}</div>
          {subtitle ? (
            <div style={{ color: "#927c7c", fontSize: 12, marginTop: 2 }}>
              {subtitle}
            </div>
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
      borderRadius: 14,
      padding: "8px 14px",
      fontWeight: 600,
      fontSize: 13,
      border: "1px solid",
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.55 : 1,
      background: "white",
      transition: "transform 120ms ease, box-shadow 120ms ease",
    };
    if (tone === "rose") {
      return { ...base, color: ROSE, borderColor: GOLD_SOFT };
    }
    if (tone === "gold") {
      return {
        ...base,
        color: INK,
        borderColor: GOLD_SOFT,
        background:
          "linear-gradient(180deg, rgba(212,175,55,0.18) 0%, rgba(212,175,55,0.08) 100%)",
      };
    }
    if (tone === "danger") {
      return { ...base, color: "#9a3f3f", borderColor: "#f3c7c7" };
    }
    return base;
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

/** ---------- “Buttered Toast” Icon ---------- **/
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
        minWidth: 280,
        maxWidth: 380,
        background: "white",
        border: `1px solid ${GOLD_SOFT}`,
        borderLeft: `6px solid ${isPurchase ? ROSE : GOLD}`,
        borderRadius: 14,
        boxShadow: "0 10px 26px rgba(0,0,0,0.12)",
        padding: "12px 14px",
        marginTop: 10,
        transform: "translateY(0)",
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
        {isPurchase ? (
          <>Nice work — that one’s <b>buttered</b>. 🧈</>
        ) : (
          <>Current {cents(toast.currentCents)} ≤ Target {cents(toast.targetCents)}</>
        )}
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
        position: "fixed",
        right: 16,
        bottom: 16,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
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
  /** Settings (persisted) */
  const [pollMs, setPollMs] = useState(() => {
    const saved = Number(localStorage.getItem("sp_poll_ms"));
    return Number.isFinite(saved) && saved >= 5000 ? saved : 20000;
  });
  useEffect(() => { localStorage.setItem("sp_poll_ms", String(pollMs)); }, [pollMs]);

  const [robloxUser, setRobloxUser] = useState(localStorage.getItem("sp_user_roblox") || "");
  const [email, setEmail] = useState(localStorage.getItem("sp_user_email") || "");
  const [quantity, setQuantity] = useState(localStorage.getItem("sp_user_qty") || "1");
  const [pickupUrl, setPickupUrl] = useState(localStorage.getItem("sp_pickup_url") || "https://starpets.pw/profile/purchases");
  useEffect(() => { localStorage.setItem("sp_user_roblox", robloxUser); }, [robloxUser]);
  useEffect(() => { localStorage.setItem("sp_user_email", email); }, [email]);
  useEffect(() => { localStorage.setItem("sp_user_qty", quantity); }, [quantity]);
  useEffect(() => { localStorage.setItem("sp_pickup_url", pickupUrl); }, [pickupUrl]);

  /** Watchlist (persisted) */
  const [rows, setRows] = useState(() => {
    const saved = localStorage.getItem("sp_items");
    if (saved) try { const p = JSON.parse(saved); if (Array.isArray(p)) return p; } catch {}
    return [{
      id: "kitty_bat_153598",
      name: "Kitty Bat",
      url: "https://starpets.pw/shop/pet/kitty_bat/153598",
      targetCents: 12,
      currentCents: null,
      lastCheckAt: null,
      error: null,
    }];
  });
  useEffect(() => { localStorage.setItem("sp_items", JSON.stringify(rows)); }, [rows]);

  /** Completed purchases + log (persisted) */
  const [completedCount, setCompletedCount] = useState(() => {
    const saved = Number(localStorage.getItem("sp_completed_count"));
    return Number.isFinite(saved) && saved >= 0 ? saved : 0;
  });
  const [purchaseLog, setPurchaseLog] = useState(() => {
    const saved = localStorage.getItem("sp_purchase_log");
    if (saved) try { const p = JSON.parse(saved); if (Array.isArray(p)) return p; } catch {}
    return [];
  });
  useEffect(() => { localStorage.setItem("sp_completed_count", String(completedCount)); }, [completedCount]);
  useEffect(() => { localStorage.setItem("sp_purchase_log", JSON.stringify(purchaseLog)); }, [purchaseLog]);

  /** Notifications */
  const [notifStatus, setNotifStatus] = useState(typeof Notification !== "undefined" ? Notification.permission : "default");
  function requestNotifications() {
    try {
      if (!("Notification" in window)) return alert("Notifications not supported in this browser.");
      Notification.requestPermission().then((p) => setNotifStatus(p));
    } catch (e) { console.warn(e); }
  }
  function canNotify() {
    return ("Notification" in window) && Notification.permission === "granted";
  }
  function notifyPurchase(itemId, name) {
    try {
      if (!canNotify()) return;
      const n = new Notification("Purchase complete", {
        body: `${name || itemId} is ready to pick up.`,
        icon: "https://static.wikia.nocookie.net/adoptme/images/c/c5/BDCAS.gif/revision/latest?cb=20240421004153",
        badge: "https://static.wikia.nocookie.net/adoptme/images/c/c5/BDCAS.gif/revision/latest?cb=20240421004153",
        silent: false,
      });
      n.onclick = () => {
        try { window.focus(); } catch {}
        window.open(pickupUrl, "_blank", "noopener");
        n.close();
      };
    } catch (e) { console.warn("notifyPurchase failed", e); }
  }

  /** Auto-open machinery: one named tab per item */
  const [armed, setArmed] = useState({});      // id -> bool
  const tabRef = useRef({});                   // id -> Window | null
  const triggeredRef = useRef({});             // id -> bool (avoid repeats)
  const notifiedRef = useRef({});              // id -> bool (toast once while at target)

  /** Toasts */
  const [toasts, setToasts] = useState([]); // {id, kind: 'target'|'purchase', ...}
  function pushToast(t) {
    setToasts((curr) => [...curr, t]);
    setTimeout(() => dismissToast(t.id), 6000);
  }
  function dismissToast(id) {
    setToasts((curr) => curr.filter((t) => t.id !== id));
  }

  /** Poll prices (serverless: /api/price?url=...) */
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pollMs, rows.length]);

  /** Navigate armed tab + trigger macro when at/below target + Toast */
  useEffect(() => {
    rows.forEach((it) => {
      const atTarget =
        it.currentCents != null &&
        it.targetCents != null &&
        it.currentCents <= it.targetCents;

      // Toast + chime when entering target
      if (atTarget && !notifiedRef.current[it.id]) {
        notifiedRef.current[it.id] = true;
        playChime();
        const tid = `t_${it.id}_${Date.now()}`;
        pushToast({ id: tid, kind: "target", itemId: it.id, name: it.name, currentCents: it.currentCents, targetCents: it.targetCents });
      } else if (!atTarget && notifiedRef.current[it.id]) {
        notifiedRef.current[it.id] = false; // reset for next time
      }

      // If not at target or not armed or already triggered, do nothing
      if (!atTarget || !armed[it.id] || triggeredRef.current[it.id]) return;

      // Build prefill (userscript reads this; auto:true to auto-run even if message missed)
      const prefill = {
        itemId: it.id,
        buyButtonSel: "button.fast-buy, .fast-buy, [data-action='fast-buy'], [data-qa='fast-buy']",
        fields: [
          { label: "Roblox Username", value: robloxUser || "" },
          { label: "Email", value: email || "" },
          { label: "Quantity", value: quantity || "1" },
        ],
        auto: true, // <- critical: userscript will auto-run
        notes: { item: it.name, sku: it.id },
      };
      const href = buildPrefillUrl(it.url, prefill);
      const target = `sp_auto_${it.id}`;

      // Ensure exactly one named tab exists; navigate it
      let w = tabRef.current[it.id];
      if (!w || w.closed) {
        try { w = window.open("about:blank", target); } catch {}
        tabRef.current[it.id] = w && !w.closed ? w : null;
      }
      try {
        if (w && !w.closed) {
          w.location.href = href;
          try { w.focus(); } catch {}
          // send sp_go to be extra explicit (works if opener link is intact)
          setTimeout(() => {
            try { w.postMessage({ type: "sp_go", itemId: it.id }, "*"); } catch {}
          }, 900);
        } else {
          window.open(href, target);
        }
        triggeredRef.current[it.id] = true;
      } catch {
        window.open(href, target);
        triggeredRef.current[it.id] = true;
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, armed, robloxUser, email, quantity]);

  /** Arm / Disarm (single named tab per item) */
  function arm(it) {
    const target = `sp_auto_${it.id}`;
    let w = tabRef.current[it.id];
    if (!w || w.closed) {
      try { w = window.open("about:blank", target); } catch {}
      tabRef.current[it.id] = w && !w.closed ? w : null;
    }
    triggeredRef.current[it.id] = false;
    setArmed((a) => ({ ...a, [it.id]: true }));
  }
  function disarm(it) {
    try { tabRef.current[it.id]?.close(); } catch {}
    tabRef.current[it.id] = null;
    triggeredRef.current[it.id] = false;
    setArmed((a) => ({ ...a, [it.id]: false }));
  }

  /** Manual trigger (send 'sp_go' to the armed tab) */
  function testMacro(it) {
    const w = tabRef.current[it.id];
    if (!w || w.closed) {
      alert("Arm this item first (creates the named tab).");
      return;
    }
    try {
      w.postMessage({ type: "sp_go", itemId: it.id }, "*");
    } catch {
      try {
        const bc = new BroadcastChannel("sp_channel");
        bc.postMessage({ type: "sp_go", itemId: it.id });
        setTimeout(() => bc.close(), 2000);
      } catch {}
    }
  }

  /** Global shortcut: Alt+G triggers first armed item */
  useEffect(() => {
    function onKey(e) {
      if (!e.altKey) return;
      if ((e.key || "").toLowerCase() !== "g") return;
      const firstArmed = rows.find(r => armed[r.id]);
      if (firstArmed) testMacro(firstArmed);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, armed]);

  /** Re-arm after purchase + increment counter + notify + Discord (postMessage + BroadcastChannel) */
  useEffect(() => {
    function onMsg(e) {
      const data = e.data || {};
      if (data.type === "sp_purchase_complete") {
        const id = data.itemId || "unknown";

        // Close used tab and re-arm a fresh blank tab
        try { tabRef.current[id]?.close(); } catch {}
        const target = `sp_auto_${id}`;
        let w = null;
        try { w = window.open("about:blank", target); } catch {}
        tabRef.current[id] = w && !w.closed ? w : null;
        triggeredRef.current[id] = false;
        setArmed((a) => ({ ...a, [id]: true }));

        // Increment completed counter
        setCompletedCount((n) => n + 1);

        // Log + Notification + Toast + Chime
        const item = rows.find(r => r.id === id);
        const name = item?.name || id;
        const entry = { id, name, at: new Date().toISOString(), pickupUrl };
        setPurchaseLog((curr) => [entry, ...curr].slice(0, 50));
        playPurchaseChime();
        notifyPurchase(id, name);
        const tid = `p_${id}_${Date.now()}`;
        pushToast({ id: tid, kind: "purchase", itemId: id, name });

        // Discord webhook ping (fire-and-forget)
        try {
          fetch("/api/discord-notify", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              itemId: id,
              name,
              price: (item?.currentCents ?? null) != null ? (item.currentCents / 100) : null,
              pickupUrl,
              link: item?.url || null,
              quantity,
              robloxUser,
              email,
            }),
          }).catch(() => {});
        } catch {}
      }
    }

    window.addEventListener("message", onMsg);
    let bc;
    try {
      bc = new BroadcastChannel("sp_channel");
      bc.onmessage = (ev) => onMsg({ data: ev.data });
    } catch {}
    return () => {
      window.removeEventListener("message", onMsg);
      try { bc && bc.close(); } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, pickupUrl, quantity, robloxUser, email]);

  /** Add / Remove items */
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
    const a = { ...armed }; delete a[row.id]; setArmed(a);
    notifiedRef.current[row.id] = false;
  }
  function updateTarget(row, dollars) {
    const tc = dollarsToCents(dollars);
    setRows((curr) => curr.map((r) => r.id === row.id ? { ...r, targetCents: tc == null ? r.targetCents : tc } : r));
  }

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
                Arm once → auto-open on target → macro runs → auto re-arm.
              </div>
            </div>
          </div>

          {/* Right: Completed + GIF */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img
              src="https://static.wikia.nocookie.net/adoptme/images/c/c5/BDCAS.gif/revision/latest?cb=20240421004153"
              alt="Adopt Me pet"
              style={{ width: 56, height: 56, borderRadius: 12, objectFit: "cover", border: `1px solid ${GOLD_SOFT}` }}
            />
            <div
              title="Completed purchases"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "white",
                border: `1px solid ${GOLD_SOFT}`,
                borderRadius: 999,
                padding: "6px 12px",
                boxShadow: "0 4px 14px rgba(0,0,0,0.06)",
              }}
            >
              <ButteredToastIcon size={18} />
              <span style={{ color: INK, fontWeight: 800 }}>{completedCount}</span>
            </div>
          </div>
        </div>

        {/* Settings */}
        <Card
          title="Settings"
          subtitle="Polling, identity, quantity, pickup link, and notifications"
          right={
            <div style={{ fontSize: 12, color: "#8b7878" }}>
              Checking every <b>{Math.round(pollMs / 1000)}s</b>
            </div>
          }
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Check rate</label>
              <select
                value={pollMs}
                onChange={(e) => setPollMs(Number(e.target.value))}
                style={{
                  width: "100%", marginTop: 6, padding: "10px 12px",
                  borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK,
                }}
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
              <input
                value={robloxUser}
                onChange={(e) => setRobloxUser(e.target.value)}
                placeholder="YourRobloxUsername"
                style={{
                  width: "100%", marginTop: 6, padding: "10px 12px",
                  borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK,
                }}
              />
            </div>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Email</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={{
                  width: "100%", marginTop: 6, padding: "10px 12px",
                  borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK,
                }}
              />
            </div>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Quantity</label>
              <input
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="1"
                style={{
                  width: "100%", marginTop: 6, padding: "10px 12px",
                  borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK,
                }}
              />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Pickup page URL</label>
              <input
                value={pickupUrl}
                onChange={(e) => setPickupUrl(e.target.value)}
                placeholder="https://starpets.pw/profile/purchases"
                style={{
                  width: "100%", marginTop: 6, padding: "10px 12px",
                  borderRadius: 12, border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK,
                }}
              />
              <div style={{ color: "#8b7878", fontSize: 12, marginTop: 6 }}>
                If your pickup page is different (e.g., <code>/profile/inventory</code>), change it here.
              </div>
            </div>
            <div>
              <label style={{ color: INK, fontSize: 13, fontWeight: 600 }}>Desktop Notifications</label>
              <div style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center" }}>
                <PillButton tone="gold" onClick={requestNotifications}>
                  {notifStatus === "granted" ? "Notifications Enabled" : "Enable Notifications"}
                </PillButton>
                <span style={{ fontSize: 12, color: "#8b7878" }}>Status: <b>{notifStatus}</b></span>
              </div>
              <div style={{ color: "#8b7878", fontSize: 12, marginTop: 6 }}>
                You’ll get a desktop alert when a purchase completes. Click it to open the pickup page.
              </div>
            </div>
          </div>
        </Card>

        {/* Add Item */}
        <Card title="Add a pet to watch" subtitle="Paste a StarPets product URL and set a target">
          <form
            onSubmit={(e) => { e.preventDefault(); addItem(e); }}
            style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1fr auto", gap: 12 }}
          >
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Name (e.g., Kitty Bat)"
              style={{
                padding: "10px 12px", borderRadius: 12,
                border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK,
              }}
              required
            />
            <input
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://starpets.pw/shop/pet/.../..."
              style={{
                padding: "10px 12px", borderRadius: 12,
                border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK,
              }}
              required
            />
            <input
              value={newTarget}
              onChange={(e) => setNewTarget(e.target.value)}
              placeholder="0.12"
              style={{
                padding: "10px 12px", borderRadius: 12,
                border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK,
              }}
              required
            />
            <PillButton tone="gold" title="Add this item" onClick={addItem}>➕ Add</PillButton>
          </form>
        </Card>

        {/* Watchlist */}
        <Card
          title="Watchlist"
          subtitle="Arm items to create a single named tab; it will auto-navigate & trigger when price ≤ target"
          right={<div style={{ color: "#8b7878", fontSize: 12 }}>{rows.length} item(s)</div>}
        >
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {["Name", "Current", "Target", "Status", "Auto-Open", "Test Macro", "Remove"].map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "10px 8px", color: "#7c6565", fontSize: 12, borderBottom: `1px dashed ${GOLD_SOFT}` }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((it) => {
                  const atTarget =
                    it.currentCents != null &&
                    it.targetCents != null &&
                    it.currentCents <= it.targetCents;
                  const isArmed = !!armed[it.id];
                  return (
                    <tr
                      key={it.id}
                      style={{
                        background: atTarget ? "rgba(212,175,55,0.06)" : "transparent",
                        borderBottom: `1px dashed ${GOLD_SOFT}`,
                      }}
                    >
                      <td style={{ padding: "10px 8px" }}>
                        <div style={{ fontWeight: 600, color: INK }}>{it.name}</div>
                        <a href={it.url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: ROSE }}>
                          open product ↗
                        </a>
                      </td>
                      <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                        {it.error ? (
                          <span style={{ color: "#9a3f3f" }}>error</span>
                        ) : it.currentCents == null ? (
                          "—"
                        ) : (
                          <span style={{ color: INK, fontWeight: 600 }}>{cents(it.currentCents)}</span>
                        )}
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
                          style={{
                            width: 88, padding: "8px 10px", borderRadius: 12,
                            border: `1px solid ${GOLD_SOFT}`, background: "white", color: INK,
                          }}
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
                        <PillButton title="Send sp_go to the armed tab" onClick={() => testMacro(it)}>
                          ▶︎ Test Macro
                        </PillButton>
                      </td>
                      <td style={{ padding: "10px 8px" }}>
                        <PillButton tone="danger" onClick={() => removeItem(it)}>🗑 Remove</PillButton>
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: 20, textAlign: "center", color: "#8b7878" }}>
                      No items yet — add one above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Purchase Log */}
        <Card
          title="Purchase Log"
          subtitle="Desktop notifications fire on each purchase. Click the alert to open your pickup page."
          right={
            <PillButton tone="gold" onClick={() => window.open(pickupUrl, "_blank", "noopener")}>
              Open Pickup Page ↗
            </PillButton>
          }
        >
          {purchaseLog.length === 0 ? (
            <div style={{ color: "#8b7878" }}>No purchases yet.</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {["When", "Item", "Pickup"].map((h) => (
                      <th key={h} style={{ textAlign: "left", padding: "10px 8px", color: "#7c6565", fontSize: 12, borderBottom: `1px dashed ${GOLD_SOFT}` }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {purchaseLog.map((p, idx) => (
                    <tr key={`${p.id}_${p.at}_${idx}`} style={{ borderBottom: `1px dashed ${GOLD_SOFT}` }}>
                      <td style={{ padding: "10px 8px", whiteSpace: "nowrap", color: INK }}>{fmtTime(p.at)}</td>
                      <td style={{ padding: "10px 8px", color: INK, fontWeight: 600 }}>{p.name || p.id}</td>
                      <td style={{ padding: "10px 8px" }}>
                        <PillButton onClick={() => window.open(p.pickupUrl || pickupUrl, "_blank", "noopener")}>
                          Open pickup ↗
                        </PillButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Footer note */}
        <div style={{ textAlign: "center", color: "#8b7878", fontSize: 12, marginTop: 8 }}>
          Closed-loop automation: single named tab → navigate on target → macro (“Fast Buy” → “Yes,Buy”) → Purchased → desktop notification + Discord ping → re-arm.
        </div>
      </div>

      {/* Toasts */}
      <ToastHost toasts={toasts} dismiss={dismissToast} />
    </div>
  );
}
