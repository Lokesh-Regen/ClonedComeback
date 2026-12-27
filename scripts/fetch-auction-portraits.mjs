/**
 * Fetch Wikimedia / Wikipedia page thumbnails for Auction XI catalog players.
 * Writes public/assets/auction/portraits/{slug}.jpg (+ ATTRIBUTION.md).
 *
 * Usage: node scripts/fetch-auction-portraits.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "public", "assets", "auction", "portraits");
const UA = "ClonedComebackAuctionBot/1.0 (local build; portraits for game UI)";

/** Disambiguation overrides when search would hit the wrong page. */
const WIKI_TITLE = {
  Marcelo: "Marcelo (footballer, born 1988)",
  Pedro: "Pedro (footballer, born 1987)",
  Rodri: "Rodri (footballer, born 1996)",
  Alisson: "Alisson Becker",
  Casemiro: "Casemiro",
  Fabinho: "Fabinho (footballer, born 1993)",
  Jorginho: "Jorginho (footballer, born December 1991)",
  Neymar: "Neymar",
  Pelé: "Pelé",
  "Ronaldo Nazário": "Ronaldo (Brazilian footballer)",
  "Cristiano Ronaldo": "Cristiano Ronaldo",
  "Johan Cruyff": "Johan Cruyff",
  "Diego Maradona": "Diego Maradona",
  "Lionel Messi": "Lionel Messi",
  "Paolo Maldini": "Paolo Maldini",
  "Zinedine Zidane": "Zinedine Zidane",
  Xavi: "Xavi (footballer, born 1980)",
  Rodri: "Rodri",
  "N'Golo Kanté": "N'Golo Kanté",
  "Claude Makélélé": "Claude Makélélé",
  "İlkay Gündoğan": "İlkay Gündoğan",
  "Roberto Carlos": "Roberto Carlos",
  "Nacho Monreal": "Nacho Monreal",
  "Franz Beckenbauer": "Franz Beckenbauer",
  "Ryan Giggs": "Ryan Giggs",
  "Wayne Rooney": "Wayne Rooney",
  "Virgil van Dijk": "Virgil van Dijk",
  "Sergio Ramos": "Sergio Ramos",
  "Javier Zanetti": "Javier Zanetti",
  "Ousmane Dembélé": "Ousmane Dembélé",
  "Kylian Mbappé": "Kylian Mbappé",
  // Search finds a namesake or a relative for these three.
  "Emiliano Martínez": "Emiliano Martínez",
  "Frank Lampard": "Frank Lampard",
  "David Beckham": "David Beckham",
};

function slug(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function wikiJson(params, attempt = 0) {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
  if (res.status === 429 && attempt < 6) {
    const wait = 2000 * 2 ** attempt;
    console.log(`(429, wait ${wait}ms) `);
    await sleep(wait);
    return wikiJson(params, attempt + 1);
  }
  if (!res.ok) throw new Error(`Wikipedia ${res.status}`);
  return res.json();
}

async function resolveTitle(name) {
  if (WIKI_TITLE[name]) return WIKI_TITLE[name];
  for (const q of [`${name} footballer`, `${name} soccer`, name]) {
    const data = await wikiJson({
      action: "query",
      list: "search",
      srsearch: q,
      srlimit: 5,
      srnamespace: 0,
    });
    const hits = data?.query?.search ?? [];
    const pick =
      hits.find((h) => /footballer|soccer|football|goalkeeper|midfielder|striker|defender/i.test(h.title + " " + (h.snippet ?? ""))) ??
      hits[0];
    if (pick?.title) return pick.title;
  }
  return null;
}

async function pageImage(title) {
  const data = await wikiJson({
    action: "query",
    titles: title,
    redirects: 1,
    prop: "pageimages|info",
    piprop: "thumbnail|name|original",
    pithumbsize: 128,
    inprop: "url",
  });
  const pages = data?.query?.pages ?? {};
  const page = Object.values(pages)[0];
  if (!page || page.missing != null) return null;
  let imageUrl = page.thumbnail?.source ?? null;
  const imageName = page.pageimage ?? "";
  // Prefer Commons thumb if pageimages empty but we know the file name.
  if (!imageUrl && imageName) {
    const fileData = await wikiJson({
      action: "query",
      titles: `File:${imageName}`,
      prop: "imageinfo",
      iiprop: "url",
      iiurlwidth: 128,
    });
    const fpage = Object.values(fileData?.query?.pages ?? {})[0];
    imageUrl = fpage?.imageinfo?.[0]?.thumburl ?? fpage?.imageinfo?.[0]?.url ?? null;
  }
  if (!imageUrl && page.original?.source) {
    // Last resort: original (may be large); still better than a miss.
    imageUrl = page.original.source;
  }
  if (!imageUrl) return null;
  return {
    title: page.title,
    pageUrl: page.fullurl ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`,
    imageUrl,
    imageName,
  };
}

async function download(url, dest) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`download ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  return buf.length;
}

async function loadCatalog() {
  const catalogPath = path.join(root, "src", "game", "auction", "catalog.ts");
  // Dynamic import via vite-less parse: extract names with regex (avoid TS transpile).
  const src = fs.readFileSync(catalogPath, "utf8");
  const names = [...src.matchAll(/name:\s*"([^"]+)"/g)].map((m) => m[1]);
  return [...new Set(names)];
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const names = await loadCatalog();
  console.log(`Fetching portraits for ${names.length} players…`);

  const attribution = [
    "# Auction player portraits — attribution",
    "",
    "Thumbnails sourced from Wikipedia / Wikimedia Commons via the MediaWiki API.",
    "Licenses vary (often CC BY-SA / GFDL). See each linked page for details.",
    "",
    "| File | Player | Wikipedia page | Image |",
    "|------|--------|----------------|-------|",
  ];
  const misses = [];
  let ok = 0;

  const existingAttr = fs.existsSync(path.join(outDir, "ATTRIBUTION.md"))
    ? fs.readFileSync(path.join(outDir, "ATTRIBUTION.md"), "utf8")
    : "";

  for (const name of names) {
    const id = slug(name);
    const dest = path.join(outDir, `${id}.jpg`);
    process.stdout.write(`  ${name}… `);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 500) {
      console.log("skip (exists)");
      ok += 1;
      // Keep prior attribution rows if present
      const rowRe = new RegExp(`^\\| \`${id}\\.jpg\` .+$`, "m");
      const m = existingAttr.match(rowRe);
      if (m) attribution.push(m[0]);
      else attribution.push(`| \`${id}.jpg\` | ${name} | (cached) | |`);
      continue;
    }
    try {
      const title = await resolveTitle(name);
      if (!title) {
        console.log("NO TITLE");
        misses.push(name);
        continue;
      }
      const img = await pageImage(title);
      if (!img?.imageUrl) {
        console.log(`no image (${title})`);
        misses.push(`${name} → ${title}`);
        continue;
      }
      const bytes = await download(img.imageUrl, dest);
      console.log(`ok (${bytes}b) ← ${title}`);
      attribution.push(
        `| \`${id}.jpg\` | ${name} | [${img.title}](${img.pageUrl}) | ${img.imageName || img.imageUrl} |`,
      );
      ok += 1;
      await sleep(800);
    } catch (e) {
      console.log(`ERR ${e.message}`);
      misses.push(`${name}: ${e.message}`);
      await sleep(1500);
    }
  }

  attribution.push("", `## Misses (${misses.length})`, "", ...misses.map((m) => `- ${m}`), "");
  fs.writeFileSync(path.join(outDir, "ATTRIBUTION.md"), attribution.join("\n"), "utf8");
  console.log(`\nDone: ${ok}/${names.length} saved to ${outDir}`);
  if (misses.length) console.log(`Misses: ${misses.length} (see ATTRIBUTION.md)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
