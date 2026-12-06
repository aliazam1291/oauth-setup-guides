"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const SUGGEST = ["Notion", "HubSpot", "Shopify", "Microsoft Graph", "Spotify"];

export default function AskBox({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const go = (value: string) => {
    const v = value.trim();
    if (v) router.push(`/generate?app=${encodeURIComponent(v)}`);
  };
  return (
    <>
      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault();
          go(q);
        }}
      >
        <label htmlFor="app" className="sr">
          App name or website
        </label>
        <input
          id="app"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="An app name or website, e.g. Notion or hubspot.com"
          autoComplete="off"
          maxLength={120}
        />
        <button type="submit">Generate guide</button>
      </form>
      <div className="tryChips">
        Try:
        {SUGGEST.map((s) => (
          <button key={s} type="button" onClick={() => go(s)}>
            {s}
          </button>
        ))}
      </div>
    </>
  );
}
