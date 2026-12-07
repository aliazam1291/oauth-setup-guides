/**
 * Keyless web search for the research agent: DuckDuckGo's HTML endpoint,
 * falling back to Bing's RSS results. No account, no API key, no card.
 * Both are best effort; the agent is told when search came back empty.
 */

export type SearchHit = { url: string; title: string; snippet?: string };

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36";

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

async function get(url: string, timeoutMs = 10_000) {
  const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html,application/xml" }, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function duckduckgo(q: string, max: number): Promise<SearchHit[]> {
  const html = await get(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`);
  const hits: SearchHit[] = [];
  const re = /class="result__a" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:class="result__snippet"[^>]*>([\s\S]*?)<\/a>)?/g;
  for (const m of html.matchAll(re)) {
    const href = m[1].replace(/&amp;/g, "&");
    const target = new URL(href, "https://duckduckgo.com").searchParams.get("uddg");
    if (!target || target.includes("duckduckgo.com/y.js")) continue; // skip ads
    hits.push({ url: target, title: decode(m[2]), snippet: m[3] ? decode(m[3]) : undefined });
    if (hits.length >= max) break;
  }
  return hits;
}

async function bing(q: string, max: number): Promise<SearchHit[]> {
  const xml = await get(`https://www.bing.com/search?format=rss&q=${encodeURIComponent(q)}`);
  const hits: SearchHit[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const link = m[1].match(/<link>([^<]+)<\/link>/)?.[1];
    if (!link || link.includes("bing.com/search")) continue;
    hits.push({
      url: decode(link),
      title: decode(m[1].match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? link),
      snippet: decode(m[1].match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? "") || undefined,
    });
    if (hits.length >= max) break;
  }
  return hits;
}

async function duckduckgoLite(q: string, max: number): Promise<SearchHit[]> {
  const html = await get(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(q)}`);
  const hits: SearchHit[] = [];
  for (const m of html.matchAll(/href="([^"]+)" class='result-link'>([\s\S]*?)<\/a>/g)) {
    const target = new URL(m[1].replace(/&amp;/g, "&"), "https://duckduckgo.com").searchParams.get("uddg");
    if (!target || target.includes("duckduckgo.com/y.js")) continue;
    hits.push({ url: target, title: decode(m[2]) });
    if (hits.length >= max) break;
  }
  return hits;
}

/**
 * Keep hits that plausibly concern this app's developer story. The fallback
 * engines answer long or odd queries with unrelated pages, and an unrelated
 * page in the notes is worse than none.
 */
function relevant(hits: SearchHit[], app: string): SearchHit[] {
  const words = app
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !["com", "io", "app", "the"].includes(w));
  const social = /(^|\.)(linkedin|facebook|instagram|twitter|tiktok|pinterest|youtube|crunchbase|zoominfo|glassdoor)\.com$/i;
  const developerish = /developer|docs|api|oauth|auth|app|integration|platform|marketplace|review|help|support|forum|community|blog|guide|scope|token|partner/i;
  return hits.filter((h) => {
    let host = "";
    try {
      host = new URL(h.url).hostname;
    } catch {
      return false;
    }
    if (social.test(host)) return false;
    const hay = `${h.url} ${h.title}`.toLowerCase();
    return (!words.length || words.some((w) => hay.includes(w))) && developerish.test(hay);
  });
}

export async function webSearch(
  q: string,
  max = 6,
  app = "",
): Promise<{ query: string; engine: string; results: SearchHit[]; error?: string }> {
  const errors: string[] = [];
  const query = q.replace(/\bsite:\S+/gi, "").replace(/\s+/g, " ").trim().slice(0, 120) || q;
  for (const [engine, fn] of [
    ["duckduckgo", duckduckgo],
    ["duckduckgo-lite", duckduckgoLite],
    ["bing", bing],
  ] as const) {
    const t = Date.now();
    try {
      const raw = await Promise.race([
        fn(query, max * 2),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timed out")), 6_000)),
      ]);
      const results = relevant(raw, app).slice(0, max);
      console.log(`[search] ${engine} "${query}" raw=${raw.length} kept=${results.length} ${Date.now() - t}ms`);
      if (results.length) return { query, engine, results };
      errors.push(`${engine}: no relevant results`);
    } catch (e) {
      console.log(`[search] ${engine} "${query}" failed after ${Date.now() - t}ms: ${e instanceof Error ? e.message : e}`);
      errors.push(`${engine}: ${e instanceof Error ? e.message : "failed"}`);
    }
  }
  return { query: q, engine: "none", results: [], error: errors.join("; ") };
}
