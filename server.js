// server.js — dynamic render with Puppeteer
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const puppeteer = require("puppeteer");

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(morgan("dev"));

function parseNum(str) {
  if (!str) return null;
  const m = String(str).match(/([0-9]+[.,][0-9]{2})/);
  return m ? parseFloat(m[1].replace(",", ".")) : null;
}

async function getBestPrice(url) {
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  try {
    const page = await browser.newPage();
    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
    );
    await page.setExtraHTTPHeaders({ "Accept-Language": "en-US,en;q=0.9" });
    await page.goto(url, { waitUntil: "networkidle2", timeout: 30000 });

    // Try several strategies to find the "Best price"
    const price = await page.evaluate(() => {
      // 1) Direct known selectors
      const directSel = [
        ".product__price",
        "[class*='product__price']",
        "[data-testid='price']",
        "[class*='price']:not([class*='old'])",
      ];
      for (const sel of directSel) {
        const el = document.querySelector(sel);
        if (el) {
          const v = el.textContent.trim();
          const n = (v.match(/([0-9]+[.,][0-9]{2})/) || [])[1];
          if (n) return n;
        }
      }

      // 2) Node that includes the words "Best price" with a number
      const all = Array.from(document.querySelectorAll("body *"));
      for (const el of all) {
        const t = (el.textContent || "").trim();
        if (/best\s*price/i.test(t)) {
          const n = (t.match(/([0-9]+[.,][0-9]{2})/) || [])[1];
          if (n) return n;
        }
      }

      // 3) Fallback: smallest price-looking number on page (in dollars)
      const bodyText = document.body.innerText;
      const matches = [...bodyText.matchAll(/([0-9]+[.,][0-9]{2})\s*\$/g)]
        .map(m => m[1])
        .map(s => parseFloat(s.replace(",", ".")))
        .filter(x => !Number.isNaN(x) && x > 0 && x < 10); // sane bounds
      if (matches.length) return String(Math.min(...matches));

      return null;
    });

    return parseNum(price);
  } finally {
    await browser.close();
  }
}

app.get("/", (_req, res) => res.json({ status: "StarPets backend online" }));

// GET /api/price?url=...
app.get("/api/price", async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ ok: false, error: "Missing ?url=" });
  try {
    const price = await getBestPrice(url);
    res.json({ ok: true, url, price });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.listen(PORT, () =>
  console.log(`✅ Backend running at http://localhost:${PORT}`)
);
