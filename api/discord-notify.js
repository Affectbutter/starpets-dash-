// client/api/discord-notify.js
export const config = { runtime: "nodejs18.x" };

// Set this in Vercel → Project → Settings → Environment Variables
const WEBHOOK = process.env.DISCORD_WEBHOOK_URL;

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      return res.status(405).json({ ok: false, error: "Method not allowed" });
    }
    if (!WEBHOOK) {
      return res.status(500).json({ ok: false, error: "Missing DISCORD_WEBHOOK_URL" });
    }

    const body = await readJson(req);
    const {
      itemId = "unknown",
      name = "Unknown Item",
      price,          // optional (number, dollars)
      pickupUrl,      // optional
      link,           // optional product url
      quantity,       // optional
      robloxUser,     // optional
      email           // optional
    } = body || {};

    const embed = {
      title: "🧈 Purchase Complete",
      description: `**${name}** is ready to pick up.`,
      color: 0xF5C542,
      fields: [
        { name: "Item ID", value: `\`${itemId}\``, inline: true },
        ...(price != null ? [{ name: "Price", value: `$${Number(price).toFixed(2)}`, inline: true }] : []),
        ...(quantity ? [{ name: "Quantity", value: String(quantity), inline: true }] : []),
        ...(robloxUser ? [{ name: "Roblox", value: robloxUser, inline: true }] : []),
        ...(email ? [{ name: "Email", value: email, inline: true }] : []),
        ...(link ? [{ name: "Product", value: link, inline: false }] : []),
        ...(pickupUrl ? [{ name: "Pickup", value: pickupUrl, inline: false }] : []),
      ],
      timestamp: new Date().toISOString(),
      footer: { text: "StarPets Rose/Gold Bot" },
      thumbnail: {
        url: "https://static.wikia.nocookie.net/adoptme/images/c/c5/BDCAS.gif/revision/latest?cb=20240421004153",
      },
    };

    const payload = {
      content: "", // or "@everyone" / "<@&ROLE_ID>"
      embeds: [embed],
    };

    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000);
    const r = await fetch(WEBHOOK, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    clearTimeout(t);

    if (!r.ok) {
      const text = await r.text().catch(() => "");
      return res.status(502).json({ ok: false, error: `discord ${r.status}`, body: text });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e?.message || "server error" });
  }
}

// ---- helper ----
async function readJson(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}
