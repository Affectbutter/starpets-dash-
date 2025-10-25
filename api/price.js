// client/api/price.js
export const config = { runtime: "nodejs18.x" };

// Simple helpers
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123 Safari/537.36";

export default async function handler(req, res) {
  try {
    const url = (req.query?.url || req.url?.split("?")[1]?.split("url=")[1] || "").trim();
    if (!url) return res.status(400).json({ ok: false, error: "Missing url" });

    let u;
    try { u = new URL(decodeURIComponent(url)); } catch { }
    if (!u) return res.status(400).json({ ok: false, error: "Bad url" });

    // Only allow StarPets pages for safety
    if (!/(\.|^)starpets\.pw$/i.test(u.hostname)) {
      return res.status(400).json({ ok: false, error: "Only starpets.pw is allowed" });
    }

    // Fetch the HTML
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 12000);
    const r = await fetch(u.toString(), {
      signal: ctrl.signal,
      headers: { "user-agent": UA, accept: "text/html,*/*" },
    });
    clearTimeout(to);

    if (!r.ok) {
      return res.status(502).json({ ok: false, error: `fetch ${r.status}` });
    }
    const html = await r.text();

    // Try several patterns – StarPets UI can shift around
    const price =
      parseFirstNumber(findAfterLabel(html, /best\s*price/i)) ??
      parseFirstNumber(findNear(html, /fast\s*buy/i)) ??
      parseFirstNumber(findNear(html, /\bprice\b/i)) ??
      null;

    if (price == null) {
      return res.status(200).json({ ok: false, error: "Price not found" });
    }
    return res.status(200).json({ ok: true, price });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e?.message || "server error" });
  }
}

// ---- tiny parsing helpers ----
function findAfterLabel(html, labelRe) {
  const m = html.match(new RegExp(`${labelRe.source}[\\s\\S]{0,300}`, labelRe.flags));
  return m ? m[0] : "";
}
function findNear(html, re) {
  const m = html.match(new RegExp(`[\\s\\S]{0,220}${re.source}[\\s\\S]{0,220}`, re.flags));
  return m ? m[0] : "";
}
function parseFirstNumber(s) {
  // Look for like "0.23$" / "$0.23" / "0.23 $" etc.
  const m = String(s).match(/(?:\$|\s|^)(\d+(?:\.\d+)?)(?=\s*\$|\s|<|$)/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}
