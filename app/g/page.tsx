"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import GuideView from "@/components/GuideView";
import { decodeGuide } from "@/lib/share";
import type { Guide } from "@/lib/schema";

export default function SharedGuide() {
  const [guide, setGuide] = useState<Guide | null | undefined>(undefined);
  useEffect(() => {
    const read = () => {
      const d = new URLSearchParams(window.location.hash.slice(1)).get("d");
      setGuide(d ? decodeGuide(d) : null);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  if (guide === undefined) return <p className="muted">Loading…</p>;
  if (guide === null)
    return (
      <p className="notice">
        This link does not contain a readable guide. <Link href="/generate">Generate one</Link>.
      </p>
    );
  return (
    <GuideView
      guide={guide}
      method="A shared, agent-generated guide. It lives entirely in this link; nothing was stored on a server. Check the evidence labels before relying on it."
    />
  );
}
