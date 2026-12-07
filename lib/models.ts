import { gateway, tool, type LanguageModel } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { z } from "zod";
import { webSearch } from "./search";
import { readPage } from "./probe";

/**
 * Three ways to run the agent, picked from the environment:
 * - "gemini" (used when GOOGLE_GENERATIVE_AI_API_KEY is set): Gemini Flash on
 *   Google's free tier. A key from AI Studio, no billing account.
 * - "gateway" (MODEL_PROVIDER=gateway): Vercel AI Gateway models and its
 *   Parallel search. Needs gateway credit on the Vercel team.
 * - "free" (fallback, nothing set): a keyless OpenAI-compatible model from
 *   Pollinations. Works with zero setup but is small, rate limited and caps
 *   prompts at ~16k characters, so runs are budgeted tightly.
 * Search is keyless in "gemini" and "free" (DuckDuckGo, then Bing); the agent
 * also has `read` to open docs pages directly, so it is not stuck if search is
 * throttled.
 */
export type Provider = "gemini" | "gateway" | "free";
export const PROVIDER: Provider =
  process.env.MODEL_PROVIDER === "gateway"
    ? "gateway"
    : process.env.MODEL_PROVIDER === "free"
      ? "free"
      : process.env.GOOGLE_GENERATIVE_AI_API_KEY
        ? "gemini"
        : "free";

const google = createGoogleGenerativeAI();
const pollinations = createOpenAICompatible({
  name: "pollinations",
  baseURL: process.env.FREE_MODEL_BASE_URL ?? "https://text.pollinations.ai/openai",
});

const DEFAULTS: Record<Provider, string> = {
  /* Free tier on 7 Dec 2026: Flash Lite allows 15 RPM / 500 RPD; 3.8 Flash only 5 RPM / 20 RPD (~2 guides a day). */
  gemini: "gemini-3.5-flash-lite",
  gateway: "anthropic/claude-sonnet-5.5",
  free: "openai",
};

function model(id: string | undefined): LanguageModel {
  const name = id ?? DEFAULTS[PROVIDER];
  if (PROVIDER === "gemini") return google(name);
  if (PROVIDER === "gateway") return gateway(name);
  return pollinations(name);
}

/** Optional Gemini thinking level (THINKING_LEVEL); levels differ by model, so none is sent unless set. */
export const PROVIDER_OPTIONS =
  PROVIDER === "gemini" && process.env.THINKING_LEVEL
    ? { google: { thinkingConfig: { thinkingLevel: process.env.THINKING_LEVEL as "low" } } }
    : undefined;

export const researchModel = () => model(process.env.RESEARCH_MODEL);
export const writerModel = () => model(process.env.WRITER_MODEL);
export const MODEL_LABEL = `${PROVIDER}: ${process.env.RESEARCH_MODEL ?? DEFAULTS[PROVIDER]}`;

const tight = PROVIDER === "free";

/**
 * Per-request research budget. The keyless model takes at most ~16,000
 * characters of prompt, tool results included; when the budget is spent the
 * tools answer with a note telling the model to write up. Every provider also
 * has a time cap so a run finishes inside the function's 300 s limit.
 */
export class Budget {
  spent = false;
  private readonly started = Date.now();
  constructor(
    public left = tight ? 7_500 : 60_000,
    private readonly maxMs = tight ? 100_000 : 150_000,
  ) {}
  take<T>(value: T): T | { note: string } {
    const size = JSON.stringify(value).length;
    if (size > this.left) {
      this.spent = true;
      return { note: "Research budget used up. Stop calling tools and write your notes from what you have." };
    }
    this.left -= size;
    return value;
  }
  /** Stop condition for the research loop: budget spent or time up. */
  done = () => this.spent || Date.now() - this.started > this.maxMs;
}

export const NOTES_LIMIT = tight ? 6_500 : 40_000;
/* Gemini's free tier allows 15 requests a minute; each step is one request, so a run (6 + up to 5 + 1 writer) stays near it. */
export const RESEARCH_STEPS = PROVIDER === "gateway" ? 10 : 6;
export const CONTINUE_STEPS = 5;
/* Backoff 2+4+8+16 s rides out a per-minute rate limit instead of failing the run. */
export const MAX_RETRIES = PROVIDER === "gemini" ? 4 : 1;

export function searchTool(budget: Budget, app: string) {
  if (PROVIDER === "gateway") return gateway.tools.parallelSearch({ mode: "fast", maxResults: 6 });
  return tool({
    description:
      "Search the web. One short, plain query per call (no site: operators), e.g. '<app> OAuth app review process'. May return nothing if the search engine throttles; then use read on official docs URLs instead.",
    inputSchema: z.object({ query: z.string().describe("search query") }),
    execute: async ({ query }) => {
      const r = await webSearch(query, tight ? 4 : 6, app);
      return budget.take({
        ...r,
        results: r.results.map((h) => ({ url: h.url, title: h.title.slice(0, 90), snippet: h.snippet?.slice(0, tight ? 140 : 300) })),
      });
    },
  });
}

export function readTool(budget: Budget) {
  return tool({
    description:
      "Read the text of a public https page (official docs, app review policy, pricing). Use it to source facts; facts read here are 'sourced' if the page is the provider's own.",
    inputSchema: z.object({ url: z.string().describe("https URL to read") }),
    execute: async ({ url }) => budget.take(await readPage(url, tight ? 1_500 : 6_000)),
  });
}
