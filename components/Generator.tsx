"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AskBox from "./AskBox";
import GuideView from "./GuideView";
import { matchLibrary } from "@/lib/guides";
import { encodeGuide } from "@/lib/share";
import type { Guide } from "@/lib/schema";

type Line = { cls: string; text: string };

export default function Generator() {
  const app = useSearchParams().get("app")?.trim() ?? "";
  const curated = app ? matchLibrary(app) : undefined;
  const [lines, setLines] = useState<Line[]>([]);
  const [guide, setGuide] = useState<Partial<Guide> | null>(null);
  const [done, setDone] = useState<Guide | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const started = useRef<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!app || started.current === app) return;
    started.current = app;
    setLines([]);
    setGuide(null);
    setDone(null);
    setError(null);
    setRunning(true);
    const add = (cls: string, text: string) => setLines((l) => [...l, { cls, text }]);
    const ctrl = new AbortController();

    (async () => {
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ query: app }),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error ?? `Request failed (${res.status})`);
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        for (;;) {
          const { value, done: end } = await reader.read();
          if (end) break;
          buf += dec.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const raw = buf.slice(0, nl);
            buf = buf.slice(nl + 1);
            if (!raw.trim()) continue;
            const ev = JSON.parse(raw);
            if (ev.type === "status") add("k", `» ${ev.message}`);
            else if (ev.type === "search") add("", `search  ${ev.query}`);
            else if (ev.type === "source") add("muted", `  found ${ev.url}`);
            else if (ev.type === "probe") add("", `open    ${ev.url}`);
            else if (ev.type === "read") add("", `read    ${ev.url}`);
            else if (ev.type === "probe-result")
              add(
                ev.error ? "warn" : ev.login ? "warn" : "ok",
                ev.error
                  ? `  ✗ ${ev.error}`
                  : `  → ${ev.status} ${ev.finalUrl}${ev.login ? "  (sign-in wall)" : ""}`,
              );
            else if (ev.type === "partial") setGuide(ev.guide);
            else if (ev.type === "done") {
              setGuide(ev.guide);
              setDone(ev.guide);
              const bad = (ev.linkChecks as { ok: boolean }[]).filter((c) => !c.ok).length;
              add(bad ? "warn" : "ok", `✓ Done. ${ev.linkChecks.length} source links checked, ${bad} failed.`);
            } else if (ev.type === "error") throw new Error(ev.message);
          }
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setError((e as Error).message);
          add("err", `✗ ${(e as Error).message}`);
        }
      } finally {
        setRunning(false);
      }
    })();
    return () => ctrl.abort();
  }, [app]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [lines]);

  const shareUrl = done && typeof window !== "undefined" ? `${window.location.origin}/g#d=${encodeGuide(done)}` : "";

  return (
    <>
      <section className="hero">
        <p className="eyebrow">Live research agent</p>
        <h1>{app ? `Researching ${app}` : "Generate a setup guide"}</h1>
        {!app && <AskBox />}
      </section>

      {curated && (
        <p className="notice">
          {curated.name} is in the curated library, checked by hand: <Link href={`/apps/${curated.slug}`}>open that guide</Link>. The
          agent is generating its own below so you can compare.
        </p>
      )}

      {app && (
        <div className="log" ref={logRef} aria-live="polite">
          {lines.length === 0 && <div className="k">» Starting…</div>}
          {lines.map((l, i) => (
            <div key={i} className={l.cls}>
              {l.text}
            </div>
          ))}
          {running && <div className="muted">…</div>}
        </div>
      )}

      {done && (
        <div className="share">
          <strong>Share this guide</strong>
          <input readOnly value={shareUrl} onFocus={(e) => e.currentTarget.select()} aria-label="Shareable link" />
          <button type="button" onClick={() => navigator.clipboard.writeText(shareUrl)}>
            Copy link
          </button>
        </div>
      )}

      {error && !guide && (
        <p className="notice">
          The agent could not finish: {error}. <Link href="/#library">Browse the library</Link> instead.
        </p>
      )}

      {guide && <GuideView guide={guide} method="Generated live by a research agent: web search on the provider's docs, signed-out visits to its developer console (the only 'tested' evidence), then a link check on every source. Nothing here was reviewed by a person." />}
    </>
  );
}
