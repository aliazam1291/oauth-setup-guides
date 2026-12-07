import { gateway, isStepCount, streamObject, streamText, tool } from "ai";
import { z } from "zod";
import { GuideSchema } from "@/lib/schema";
import { library } from "@/lib/guides";
import { probe, linkStatus } from "@/lib/probe";

export const maxDuration = 300;

const RESEARCH_MODEL = process.env.RESEARCH_MODEL ?? "anthropic/claude-sonnet-5.5";
const WRITER_MODEL = process.env.WRITER_MODEL ?? "anthropic/claude-sonnet-5.5";

/* Best-effort abuse guard for a public demo: a few runs per IP per hour. */
const hits = new Map<string, number[]>();
const LIMIT = Number(process.env.RUNS_PER_HOUR ?? 6);
function allowed(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= LIMIT) return false;
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

const today = () => new Date().toISOString().slice(0, 10);

const RESEARCH_SYSTEM = `You research what it takes for a developer to get an OAuth app for a third-party service working for real users.
Today is ${today()}.

Work like an integrations engineer:
1. Find the provider's official developer docs: where apps are registered, the OAuth flow, scopes, token lifetimes.
2. Find what gates production: app review, verification, security assessment, marketplace listing, partner programmes, paid plans, rate limits for unreviewed apps. Find stated review times.
3. Use the probe tool on the app-registration / developer-console URL (and any review or pricing page) to see what a signed-out developer actually hits. Probe results are your only "tested" evidence.
4. Look for forum or blog reports of real-world wait times and rejection reasons; treat them as uncertain.

Prefer official provider domains. Note the exact URL for every fact. If something is unclear or contradicted, say so instead of guessing.
Finish with compact research notes: facts with URLs, what each probe showed, contradictions, and open questions.`;

const WRITER_SYSTEM = `You turn research notes into a setup guide for developers. Be concrete and honest.
Rules:
- Only use facts in the notes. If the notes do not support a claim, leave it out or put it in evidence as "uncertain".
- evidence.status: "tested" ONLY for what a probe observed (say what it showed); "sourced" for facts stated on an official provider page (give the URL); "uncertain" for forums, blogs, inference or contradictions.
- Steps run from zero to production, with owner: agent (an agent can do or draft it), you (needs the developer: login, legal, payment, judgement), provider (waiting on the provider).
- Times are ranges and say what drives them. Never invent a review SLA.
- checkedOn = ${today()}.`;

export async function POST(req: Request) {
  const { query } = (await req.json().catch(() => ({}))) as { query?: string };
  const app = (query ?? "").trim().slice(0, 120);
  if (app.length < 2) return Response.json({ error: "Give an app name or website." }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allowed(ip)) return Response.json({ error: "Rate limit: try again in an hour, or browse the library." }, { status: 429 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: Record<string, unknown>) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      try {
        send({ type: "status", phase: "research", message: `Researching ${app}…` });

        const research = streamText({
          model: gateway(RESEARCH_MODEL),
          system: RESEARCH_SYSTEM,
          prompt: `Service to research: ${app}\n\nFor calibration, guides already in our library cover: ${library.map((g) => `${g.name} (${g.verdict.difficulty})`).join(", ")}.`,
          tools: {
            search: gateway.tools.parallelSearch({ mode: "fast", maxResults: 6 }),
            probe: tool({
              description:
                "Open a URL like a signed-out developer would (follows redirects). Use it on the app-registration console and review/pricing pages to see what is really there.",
              inputSchema: z.object({ url: z.string().describe("https URL to open") }),
              execute: async ({ url }) => probe(url),
            }),
          },
          stopWhen: isStepCount(8),
        });

        for await (const part of research.fullStream) {
          if (part.type === "error") {
            // Surface the provider's own message (e.g. gateway credit or rate limits) instead of a generic "no output".
            const err = part.error;
            throw new Error(err instanceof Error ? err.message : String(err));
          }
          if (part.type === "tool-call") {
            const input = part.input as Record<string, unknown>;
            if (part.toolName === "search") {
              const q = (input.search_queries as string[] | undefined)?.join(" · ") ?? (input.objective as string | undefined) ?? "";
              send({ type: "search", query: q });
            } else if (part.toolName === "probe") {
              send({ type: "probe", url: input.url });
            }
          } else if (part.type === "tool-result" && part.toolName === "probe") {
            const r = part.output as Awaited<ReturnType<typeof probe>>;
            send({
              type: "probe-result",
              url: r.requested,
              finalUrl: r.finalUrl,
              status: r.status,
              login: r.looksLikeLogin,
              error: r.error,
            });
          } else if (part.type === "tool-result" && part.toolName === "search") {
            const out = part.output as { results?: { url: string; title?: string | null }[] } | undefined;
            for (const r of out?.results?.slice(0, 4) ?? []) send({ type: "source", url: r.url, title: r.title ?? r.url });
          }
        }
        const notes = await research.text;

        send({ type: "status", phase: "write", message: "Writing the guide…" });
        const guide = streamObject({
          model: gateway(WRITER_MODEL),
          schema: GuideSchema,
          system: WRITER_SYSTEM,
          prompt: `Service: ${app}\n\nResearch notes:\n${notes}`,
        });
        for await (const partial of guide.partialObjectStream) send({ type: "partial", guide: partial });
        const final = await guide.object;

        send({ type: "status", phase: "verify", message: `Checking ${final.sources.length} source links…` });
        const checks = await Promise.all(final.sources.map((s) => linkStatus(s.url)));
        const broken = checks.filter((c) => !c.ok);
        for (const b of broken) {
          final.evidence.push({
            claim: `Source link ${b.url}`,
            status: "uncertain",
            note: `Link check returned ${b.status ?? "no response"} after generation; treat facts from it with care.`,
          });
        }
        send({ type: "done", guide: final, linkChecks: checks });
      } catch (e) {
        send({ type: "error", message: e instanceof Error ? e.message : "Generation failed" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
