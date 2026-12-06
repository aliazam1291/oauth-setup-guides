import type { Guide } from "@/lib/schema";

type Partial<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] };
type AnyGuide = Guide | Partial<Guide>;

const DIFF: Record<string, string> = {
  easy: "Easy",
  moderate: "Moderate",
  hard: "Hard",
  gated: "Gated",
};
const REVIEW: Record<string, string> = {
  none: "No review",
  optional: "Review optional",
  conditional: "Review sometimes",
  required: "Review required",
};
const OWNER: Record<string, string> = { agent: "Agent", you: "You", provider: "Provider" };

function list<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v.filter(Boolean) as T[]) : [];
}

export function DifficultyBadge({ value }: { value?: string }) {
  if (!value) return null;
  return <span className={`badge diff-${value}`}>{DIFF[value] ?? value}</span>;
}

export default function GuideView({ guide, method }: { guide: AnyGuide; method?: string }) {
  const g = guide as Partial<Guide>;
  const v = g.verdict ?? {};
  const steps = list<NonNullable<Guide["steps"]>[number]>(g.steps);
  const evidence = list<Guide["evidence"][number]>(g.evidence);
  const counts = { tested: 0, sourced: 0, uncertain: 0 } as Record<string, number>;
  for (const e of evidence) if (e?.status) counts[e.status] = (counts[e.status] ?? 0) + 1;

  return (
    <article className="guide">
      <header className="guideHead">
        <p className="eyebrow">{g.category ?? " "}</p>
        <h1>{g.name ?? "…"}</h1>
        {v.headline && <p className="headline">{v.headline}</p>}
        <div className="chips">
          <DifficultyBadge value={v.difficulty} />
          {v.review && <span className={`badge review-${v.review}`}>{REVIEW[v.review] ?? v.review}</span>}
          {v.cost && <span className="badge plain">{v.cost}</span>}
        </div>
      </header>

      <dl className="verdict">
        <div>
          <dt>First working token</dt>
          <dd>{v.timeToFirstToken ?? "…"}</dd>
        </div>
        <div>
          <dt>Any user can connect</dt>
          <dd>{v.timeToProduction ?? "…"}</dd>
        </div>
      </dl>

      {g.summary && <p className="summary">{g.summary}</p>}
      {method && (
        <p className="method">
          <strong>How this guide was made.</strong> {method}
        </p>
      )}

      {steps.length > 0 && (
        <section>
          <h2>Steps, zero to production</h2>
          <ol className="steps">
            {steps.map((s, i) => (
              <li key={i} className={`step owner-${s?.owner ?? "x"}`}>
                <div className="stepTop">
                  <span className="phase">{s?.phase}</span>
                  {s?.owner && <span className={`owner owner-${s.owner}`}>{OWNER[s.owner] ?? s.owner}</span>}
                  {s?.effort && <span className="effort">{s.effort}</span>}
                </div>
                <h3>{s?.title}</h3>
                <p>{s?.detail}</p>
                {s?.link && (
                  <a href={s.link} target="_blank" rel="noreferrer" className="small">
                    {s.link.replace(/^https?:\/\//, "")} ↗
                  </a>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="two">
        <section>
          <h2>What an agent can do</h2>
          <ul className="ticks agent">{list<string>(g.agentCan).map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
        <section>
          <h2>Where you take over</h2>
          <ul className="ticks you">{list<string>(g.youTakeOver).map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
      </div>

      <div className="two">
        <section>
          <h2>Requirements</h2>
          <ul>{list<string>(g.requirements).map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
        <section>
          <h2>Nuances that change the plan</h2>
          <ul>{list<string>(g.nuances).map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
      </div>

      {list(g.blockers).length > 0 && (
        <section>
          <h2>Blockers and how to get past them</h2>
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>You see</th>
                  <th>Because</th>
                  <th>Do this</th>
                </tr>
              </thead>
              <tbody>
                {list<Guide["blockers"][number]>(g.blockers).map((b, i) => (
                  <tr key={i}>
                    <td>{b?.symptom}</td>
                    <td>{b?.cause}</td>
                    <td>{b?.fix}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {evidence.length > 0 && (
        <section>
          <h2>Evidence</h2>
          <p className="muted">
            <span className="ev ev-tested">tested {counts.tested}</span> observed in a setup attempt ·{" "}
            <span className="ev ev-sourced">sourced {counts.sourced}</span> stated by the provider ·{" "}
            <span className="ev ev-uncertain">uncertain {counts.uncertain}</span> forums, inference or not confirmed
          </p>
          <ul className="evidence">
            {evidence.map((e, i) => (
              <li key={i}>
                <span className={`ev ev-${e?.status}`}>{e?.status}</span>
                <div>
                  <p>{e?.claim}</p>
                  {e?.note && <p className="muted small">{e.note}</p>}
                  {e?.source && (
                    <a href={e.source} target="_blank" rel="noreferrer" className="small">
                      {e.source.replace(/^https?:\/\//, "")} ↗
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {list(g.sources).length > 0 && (
        <section>
          <h2>Sources</h2>
          <ul className="sources">
            {list<Guide["sources"][number]>(g.sources).map((s, i) => (
              <li key={i}>
                <a href={s?.url} target="_blank" rel="noreferrer">
                  {s?.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {g.checkedOn && <p className="muted small">Researched {g.checkedOn}. Provider rules change; re-check dates and prices before relying on them.</p>}
    </article>
  );
}
