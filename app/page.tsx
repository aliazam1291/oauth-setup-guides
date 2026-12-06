import Link from "next/link";
import AskBox from "@/components/AskBox";
import { DifficultyBadge } from "@/components/GuideView";
import { library } from "@/lib/guides";

export default function Home() {
  return (
    <>
      <section className="hero">
        <p className="eyebrow">OAuth app setup and approval</p>
        <h1>How long until real users can connect?</h1>
        <p>
          Registering an OAuth app takes minutes. Getting it approved so anyone can connect can take months. Each guide here says
          how hard it is, how long it takes including review waits, what an agent can do for you and where you have to take
          over, and how sure we are of every claim.
        </p>
        <AskBox />
        <p className="muted small">
          A research agent searches the provider&apos;s docs, opens the developer console the way a signed-out developer would, writes the
          guide and checks its links. Takes about a minute. The result is a shareable link.
        </p>
      </section>

      <section id="library">
        <h2>Library</h2>
        <p className="muted">Five apps chosen to cover the range, from self-serve to blocked by review or money.</p>
        <div className="lib">
          {library.map((g) => (
            <Link key={g.slug} href={`/apps/${g.slug}`} className="card">
              <DifficultyBadge value={g.verdict.difficulty} />
              <h3>{g.name}</h3>
              <p>{g.verdict.headline}</p>
              <p>
                <strong>First token:</strong> {g.verdict.timeToFirstToken}
              </p>
            </Link>
          ))}
        </div>

        <div className="tableWrap">
          <table className="compare">
            <thead>
              <tr>
                <th>App</th>
                <th>Difficulty</th>
                <th>Review</th>
                <th>Until any user can connect</th>
                <th>Evidence</th>
              </tr>
            </thead>
            <tbody>
              {library.map((g) => {
                const c = { tested: 0, sourced: 0, uncertain: 0 } as Record<string, number>;
                g.evidence.forEach((e) => c[e.status]++);
                return (
                  <tr key={g.slug}>
                    <td>
                      <Link href={`/apps/${g.slug}`}>{g.name}</Link>
                    </td>
                    <td>
                      <DifficultyBadge value={g.verdict.difficulty} />
                    </td>
                    <td>{g.verdict.review}</td>
                    <td>{g.verdict.timeToProduction}</td>
                    <td className="small">
                      {c.tested} tested · {c.sourced} sourced · {c.uncertain} uncertain
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
