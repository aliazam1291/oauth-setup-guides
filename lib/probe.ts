/**
 * The agent's "attempt": open a developer-console or docs URL the way a
 * signed-out developer would, follow redirects, and report where it landed.
 * Anything it observes this way can be marked `tested`; the rest is
 * `sourced` (provider page) or `uncertain`.
 *
 * Guarded so a public endpoint cannot be pointed at internal hosts.
 */

const BLOCKED_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?|metadata\.)/i;

export type ProbeResult = {
  requested: string;
  finalUrl: string | null;
  status: number | null;
  hops: string[];
  title: string | null;
  looksLikeLogin: boolean;
  error?: string;
};

function safe(url: string): URL | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    if (BLOCKED_HOST.test(u.hostname) || /^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

export async function probe(url: string, timeoutMs = 8000): Promise<ProbeResult> {
  const hops: string[] = [];
  let current = safe(url);
  if (!current) return { requested: url, finalUrl: null, status: null, hops, title: null, looksLikeLogin: false, error: "blocked or invalid URL (https only, public hosts)" };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    for (let i = 0; i < 6; i++) {
      const res = await fetch(current, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: { "user-agent": "oauth-setup-guides/1.0 (research agent)", accept: "text/html,*/*" },
      });
      const loc = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && loc) {
        const next = safe(new URL(loc, current).toString());
        hops.push(`${res.status} → ${loc}`);
        if (!next) break;
        current = next;
        continue;
      }
      const html = (res.headers.get("content-type") ?? "").includes("html") ? (await res.text()).slice(0, 200_000) : "";
      const title = html.match(/<title[^>]*>([^<]{0,200})<\/title>/i)?.[1]?.trim() ?? null;
      const finalUrl = current.toString();
      const looksLikeLogin =
        /login|signin|sign-in|sign_in|accounts\.|auth\/|oauth\/authorize|sso/i.test(finalUrl) ||
        /sign in|log in|login/i.test(title ?? "");
      return { requested: url, finalUrl, status: res.status, hops, title, looksLikeLogin };
    }
    return { requested: url, finalUrl: current.toString(), status: null, hops, title: null, looksLikeLogin: false, error: "too many redirects" };
  } catch (e) {
    return { requested: url, finalUrl: null, status: null, hops, title: null, looksLikeLogin: false, error: e instanceof Error ? e.message : "fetch failed" };
  } finally {
    clearTimeout(timer);
  }
}

/** Light check used on every source after generation: does the link resolve? */
export async function linkStatus(url: string): Promise<{ url: string; ok: boolean; status: number | null }> {
  const r = await probe(url, 6000);
  return { url, ok: r.status !== null && r.status < 400, status: r.status };
}
