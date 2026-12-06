import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "OAuth setup guides — how long until real users can connect?",
  description:
    "Setup and approval guides for OAuth apps: difficulty, time including review waits, what an agent can do and where you take over. Submit any app to generate one live.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <Link href="/" className="brand">
            OAuth setup guides
          </Link>
          <nav>
            <Link href="/#library">Library</Link>
            <Link href="/generate">Generate a guide</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="foot">
          Curated guides were checked against provider docs and signed-out setup attempts on 6 Dec 2026. Generated guides are
          researched live by an agent and say how sure they are.
        </footer>
      </body>
    </html>
  );
}
