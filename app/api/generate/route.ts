import { isStepCount, streamObject, streamText, tool } from "ai";
import { z } from "zod";
import { GuideSchema } from "@/lib/schema";
import { library } from "@/lib/guides";
import { probe, linkStatus } from "@/lib/probe";
import { Budget, CONTINUE_STEPS, MAX_RETRIES, MODEL_LABEL, NOTES_LIMIT, RESEARCH_STEPS, readTool, researchModel, searchTool, writerModel } from "@/lib/models";
import type { readPage } from "@/lib/probe";
import { PROVIDER, PROVIDER_OPTIONS } from "@/lib/models";

const GUIDE_JSON_SCHEMA = JSON.stringify(z.toJSONSchema(GuideSchema));

export const maxDuration = 300;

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
1. Find the provider's official developer docs: where apps are registered, the OAuth flow, scopes, token lifetimes. Use search with short plain queries; then use read on the most relevant official pages (you may also read likely docs URLs directly, e.g. https://developers.<app>.com, if search returns nothing).
2. Find what gates production: app review, verification, security assessment, marketplace listing, partner programmes, paid plans, rate limits for unreviewed apps. Find stated review times.
3. Use the probe tool on the app-registration / developer-console URL (and any review or pricing page) to see what a signed-out developer actually hits. Probe results are your only "tested" evidence.
4. Look for forum or blog reports of real-world wait times and rejection reasons; treat them as uncertain.

Your notes must cover each of these, or say plainly that you could not find it:
(a) where an OAuth app is registered (console URL) and what the form asks for;
(b) redirect URIs, scopes and any scope tiers (sensitive/restricted, admin-only);
(c) the authorize and token endpoints, token lifetime and refresh;
(d) what is needed before ANY user can connect: review, verification, security assessment, marketplace listing, partner or paid plan, and stated timelines;
(e) limits for apps before review (user caps, rate limits, test users), and costs;
(f) common errors or rejection reasons and how to fix them.

Do not write your notes until you have read at least four official provider pages and probed at least one app-registration or console URL. Prefer official provider domains. Note the exact URL for every fact. If something is unclear or contradicted, say so instead of guessing.
Finish with research notes organised under (a)-(f): facts with URLs, what each probe showed, contradictions, and open questions.`;

const WRITER_SYSTEM = `You turn research notes into a setup guide for developers. Be concrete and honest.
Rules:
- Only use facts in the notes. If the notes do not support a claim, leave it out or put it in evidence as "uncertain".
- evidence.status: "tested" ONLY for what a probe observed (say what it showed); "sourced" for facts stated on an official provider page (give the URL); "uncertain" for forums, blogs, inference or contradictions.
- Steps run from zero to production, with owner: agent (an agent can do or draft it), you (needs the developer: login, legal, payment, judgement), provider (waiting on the provider).
- Steps: 6-10, from creating the developer account to the first real user connecting. Cover registering the app, redirect URIs and scopes, implementing the authorize and token exchange, refresh handling, testing with your own account, then whatever gates production (review, verification, listing, or "none required"). Each detail names the exact screen, field or endpoint from the notes.
- Blockers: 2-4, the errors or rejections a developer will actually hit (redirect URI mismatch, scope not approved, review rejection...), each with its fix.
- Nuances: 3-6 things that change the plan. agentCan / youTakeOver: 3-5 concrete items each.
- Evidence: 5-8 load-bearing claims. Every probe in the notes becomes a "tested" item that says what was observed.
- Times are ranges and say what drives them. Never invent a review SLA: if the notes give no review or approval time, timeToProduction must start with "Review time not published" and say what it depends on, and any step waiting on the provider has effort "not published". Do not write "1-3 days" or any other duration the notes do not contain.
- checkedOn = ${today()}.
Return the guide as one JSON object that matches the schema.`;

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
        send({ type: "status", phase: "research", message: `Researching ${app}… (${MODEL_LABEL})` });

        const t0 = Date.now();
        const budget = new Budget();
        /* What the tools returned, kept compact: the writer's fallback if the model hits the step cap before writing notes. */
        const trail: string[] = [];
        let goodReads = 0;
        let probes = 0;
        const prompt = `Service to research: ${app}\n\nFor calibration, guides already in our library cover: ${library.map((g) => `${g.name} (${g.verdict.difficulty})`).join(", ")}.`;
        const tools = {
          search: searchTool(budget, app),
          read: readTool(budget),
          probe: tool({
            description:
              "Open a URL like a signed-out developer would (follows redirects). Use it on the app-registration console and review/pricing pages to see what is really there.",
            inputSchema: z.object({ url: z.string().describe("https URL to open") }),
            execute: async ({ url }) => budget.take(await probe(url)),
          }),
        };
        const common = {
          model: researchModel(),
          system: RESEARCH_SYSTEM,
          tools,
          stopWhen: [isStepCount(RESEARCH_STEPS), budget.done],
          providerOptions: PROVIDER_OPTIONS,
          maxRetries: MAX_RETRIES,
          onStepFinish: (step: { finishReason: string; toolCalls: { toolName: string }[]; text: string }) =>
            console.log(
              `[research] ${app} step done: finish=${step.finishReason} tools=${step.toolCalls.map((t) => t.toolName).join(",") || "-"} text=${step.text.length}ch t=${Math.round((Date.now() - t0) / 1000)}s`,
            ),
        };

        const consume = async (research: ReturnType<typeof streamText<typeof tools>>) => {
        for await (const part of research.fullStream) {
          if (part.type === "error") {
            // Surface the provider's own message (e.g. gateway credit or rate limits) instead of a generic "no output".
            const err = part.error;
            throw new Error(err instanceof Error ? err.message : String(err));
          }
          if (part.type === "tool-call") console.log(`[research] tool-call ${part.toolName} t=${Math.round((Date.now() - t0) / 1000)}s`);
          if (part.type === "tool-call") {
            const input = part.input as Record<string, unknown>;
            if (part.toolName === "search") {
              const q = (input.query as string | undefined) ?? (input.search_queries as string[] | undefined)?.join(" · ") ?? (input.objective as string | undefined) ?? "";
              send({ type: "search", query: q });
            } else if (part.toolName === "probe") {
              send({ type: "probe", url: input.url });
            } else if (part.toolName === "read") {
              send({ type: "read", url: input.url });
            }
          } else if (part.type === "tool-result" && (part.output as { note?: string } | undefined)?.note) {
            send({ type: "status", phase: "research", message: "Research budget reached; writing up." });
          } else if (part.type === "tool-result" && part.toolName === "read") {
            const r = part.output as Awaited<ReturnType<typeof readPage>>;
            trail.push(`READ ${r.url} status ${r.status ?? "-"}${r.error ? ` error ${r.error}` : ""}: ${r.text.slice(0, 600)}`);
            if (r.text.length > 300) goodReads++;
            if (r.text) send({ type: "source", url: r.url, title: r.title ?? r.url });
          } else if (part.type === "tool-result" && part.toolName === "probe") {
            const r = part.output as Awaited<ReturnType<typeof probe>>;
            if (r.status) probes++;
            trail.push(
              `PROBE ${r.requested} -> ${r.finalUrl ?? "-"} status ${r.status ?? "-"}${r.looksLikeLogin ? " (sign-in wall)" : ""}${r.title ? ` title "${r.title}"` : ""}${r.error ? ` error ${r.error}` : ""}`,
            );
            send({
              type: "probe-result",
              url: r.requested,
              finalUrl: r.finalUrl,
              status: r.status,
              login: r.looksLikeLogin,
              error: r.error,
            });
          } else if (part.type === "tool-result" && part.toolName === "search") {
            const out = part.output as { results?: { url: string; title?: string | null; snippet?: string }[] } | undefined;
            for (const r of out?.results?.slice(0, 4) ?? []) {
              trail.push(`SEARCH HIT ${r.url} "${r.title ?? ""}" ${r.snippet ?? ""}`);
              send({ type: "source", url: r.url, title: r.title ?? r.url });
            }
          }
        }
        };

        const first = streamText({ ...common, prompt, abortSignal: AbortSignal.timeout(110_000) });
        await consume(first);
        let written = (await first.text).trim();

        /* Small models tend to stop after a search or two. If the evidence is thin and there is time, send it back once. */
        if (PROVIDER !== "free" && (goodReads < 3 || probes < 1) && Date.now() - t0 < 70_000) {
          send({
            type: "status",
            phase: "research",
            message: `Only ${goodReads} pages read and ${probes} probes so far; continuing research…`,
          });
          console.log(`[research] ${app} continuing: reads=${goodReads} probes=${probes}`);
          const slug = app.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[./\s]/)[0];
          const second = streamText({
            ...common,
            stopWhen: [isStepCount(CONTINUE_STEPS), budget.done],
            messages: [
              { role: "user", content: prompt },
              ...(await first.response).messages,
              {
                role: "user",
                content: `So far you have read ${goodReads} official pages successfully and probed ${probes} URLs. That is not enough. Read official ${app} developer docs on OAuth, app registration, scopes, and review / marketplace listing (try URLs such as https://developers.${slug}.com or https://${slug}.com/developers if search is unhelpful), probe the app-registration console, then write your notes covering (a)-(f).`,
              },
            ],
            abortSignal: AbortSignal.timeout(90_000),
          });
          await consume(second);
          written = (await second.text).trim() || written;
        }
        const notes = (
          written.length > 200 ? written : `${written}\n\nRaw research trail (no notes were written; use only what these show):\n${trail.join("\n")}`
        ).slice(0, NOTES_LIMIT);

        send({ type: "status", phase: "write", message: "Writing the guide…" });
        const write = async () => {
          const guide = streamObject({
            model: writerModel(),
            schema: GuideSchema,
            /* The keyless endpoint only offers plain JSON mode, so the schema itself goes in the prompt there. */
            system: PROVIDER === "free" ? `${WRITER_SYSTEM}\nJSON Schema to follow exactly (field names and enums):\n${GUIDE_JSON_SCHEMA}` : WRITER_SYSTEM,
            prompt: `Service: ${app}\n\nResearch notes:\n${notes}`,
            providerOptions: PROVIDER_OPTIONS,
            maxRetries: MAX_RETRIES,
            abortSignal: AbortSignal.timeout(140_000),
          });
          console.log(`[write] ${app} started t=${Math.round((Date.now() - t0) / 1000)}s notes=${notes.length}ch`);
          for await (const partial of guide.partialObjectStream) send({ type: "partial", guide: partial });
          return guide.object;
        };
        let final;
        try {
          final = await write();
        } catch (e) {
          // Small models sometimes return JSON that misses the schema; one retry usually lands.
          send({ type: "status", phase: "write", message: `Guide did not match the schema (${e instanceof Error ? e.message : "error"}); retrying once…` });
          final = await write();
        }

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
