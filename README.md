# OAuth setup guides

How long until real users can connect to your integration? Registering an OAuth app takes minutes; getting it approved so that anyone can connect can take months. This app answers that question per provider.

- **Library**: five hand-checked guides chosen to cover the range: GitHub (easy), Slack (moderate), Google/Gmail (hard), Zoom (review-gated), X (gated by cost).
- **Live agent**: type any app name or website. An agent researches it, opens its developer console as a signed-out developer would, writes a guide in the same format and checks every link. The result is a shareable URL.

Every guide gives difficulty, time to first token and time to production (approval waits included), steps tagged by who does them (agent, you, provider), requirements, nuances, blockers with fixes, and an evidence table that marks each claim **tested**, **sourced** or **uncertain**.

**Live:** https://oauth-setup-guides-phi.vercel.app · try the agent: https://oauth-setup-guides-phi.vercel.app/generate?app=Spotify

## Run it

```bash
npm install
npm run dev
```

The library works with no configuration. The live agent picks its model from the environment (`lib/models.ts`):

| Setting | Model | Needs |
|---|---|---|
| `GOOGLE_GENERATIVE_AI_API_KEY` set (recommended) | `gemini-3.5-flash-lite` on Google's free tier (15 requests a minute, 500 a day) | A key from [AI Studio](https://aistudio.google.com/apikey); no billing account |
| `MODEL_PROVIDER=gateway` | `anthropic/claude-sonnet-5.5` via the [Vercel AI Gateway](https://vercel.com/docs/ai-gateway), with its Parallel search | Gateway credit on the Vercel team (OIDC on Vercel, `AI_GATEWAY_API_KEY` locally) |
| nothing set | A keyless model from Pollinations | Nothing, but it is small, rate limited and capped at ~16k characters of prompt, so runs are budgeted tightly and can fail |

Web search is keyless (DuckDuckGo, then Bing) except on the gateway. The agent can also `read` official docs pages directly, so a throttled search engine does not stop it.

Optional: `RESEARCH_MODEL` and `WRITER_MODEL` to override the model id, `RUNS_PER_HOUR` (default 6 per IP).

No credentials are in this repository.

## How the agent works

`app/api/generate/route.ts`, streamed to the browser as NDJSON so the reader watches the research happen:

1. **Research** (`streamText`, up to 10 steps, with a size and time budget so a run fits the 300 s function limit) with three tools:
   - `search`: keyless web search (DuckDuckGo, then Bing), filtered to results that mention the app; or the gateway's Parallel search.
   - `read`: the text of an official docs, review-policy or pricing page. Facts read here are *sourced*.
   - `probe`: fetches a URL with redirects followed by hand and reports where it landed, the HTTP status and whether it hit a sign-in wall (`lib/probe.ts`; https only, private hosts blocked). This is the agent's setup attempt, and the only thing it may label *tested*.
2. **Write** (`streamObject` against `GuideSchema` in `lib/schema.ts`): the notes become a typed guide; the page renders it as it streams.
3. **Verify**: every source URL is fetched. Failures are appended to the evidence as *uncertain*, so a dead link is visible rather than hidden.

Typing an app that is already in the library (say "gmail") still runs the agent, but the page points to the curated guide so the two can be compared.

## Key decisions

- **One schema for curated and generated guides.** The same page renders both, and a reader can compare the agent's Slack guide with the hand-checked one. The schema's field descriptions double as the writing brief for the model.
- **Evidence is a first-class field, not a footnote.** The brief asked for honesty about what was tested, sourced or uncertain. Each guide carries the load-bearing claims with a status and a source; the summary counts sit at the top of the evidence table.
- **"Tested" means observed.** For curated guides, that is what I saw in a browser on 6 Dec 2026 (signed-out pages, or signed-in wizards walked to the first screen without creating anything). For the agent, it is only what `probe` returned. A doc saying something is *sourced*; a forum saying it is *uncertain*.
- **Two times, not one.** "First working token" and "any user can connect" are the numbers a developer plans with, and they diverge hugely (Google: 20 minutes against several weeks of review).
- **Owner per step.** Agent / you / provider makes the hand-off visible: what to automate, what needs a human with a login or a signature, and what is simply waiting.
- **Sharing without a database.** A generated guide is compressed into the URL fragment (`/g#d=…`, lz-string). Nothing is stored, nothing to secure, and the fragment never reaches the server. The cost is long URLs.
- **Five apps for spread rather than more apps.** Each one represents a different kind of friction: none, a distribution penalty, verification plus a security audit, mandatory review, and money.

## Limitations

- The agent cannot sign in, so it never reaches the inside of a console. Its "tested" evidence is limited to what a signed-out visitor sees; walking a signed-in wizard would need a browser agent and a throwaway account per provider.
- Generated guides are not reviewed by a person and can be wrong. The evidence labels are the safeguard, not a guarantee; the model is told to mark anything it cannot source as uncertain, but it can still misjudge.
- Review times are the providers' stated maxima or developer reports, not measured. No app was taken through review.
- Rate limiting is in memory per serverless instance, which is best effort. A real deployment would use a shared store and cache guides per app.
- Generated guides are not added to the library automatically. Getting to 100 apps would mean a review queue: generate, have a person check the evidence, then promote.
- Provider rules change monthly. Every guide carries its research date.

See [VERIFICATION.md](VERIFICATION.md) for what checking the guides against real sources found and corrected.
