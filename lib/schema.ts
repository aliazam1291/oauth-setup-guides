import { z } from "zod";

/**
 * One guide = one answer to "what does it take to get an OAuth app for X
 * ready for real users?" Curated guides and agent-generated guides share
 * this shape, so the same page renders both and a reader can compare them.
 */

export const Difficulty = z.enum(["easy", "moderate", "hard", "gated"]);
export const Review = z.enum(["none", "optional", "conditional", "required"]);
export const Owner = z.enum(["agent", "you", "provider"]);
export const EvidenceStatus = z.enum(["tested", "sourced", "uncertain"]);

export const StepSchema = z.object({
  phase: z
    .string()
    .describe("Short phase name, e.g. 'Register', 'Configure', 'Go live', 'Review'"),
  title: z.string().describe("Imperative step title, under 10 words"),
  detail: z.string().describe("What exactly to do, with field names and values. 1-3 sentences."),
  owner: Owner.describe(
    "agent = an agent can do or draft this for the developer; you = needs the developer (login, legal, payment, judgement); provider = waiting on the provider",
  ),
  effort: z.string().describe("Hands-on time or wait, e.g. '5 min', '2-3 business days'"),
  link: z.string().optional().describe("Direct URL to the console page or doc for this step"),
});

export const GuideSchema = z.object({
  name: z.string().describe("App/provider name, e.g. 'Slack'"),
  website: z.string().describe("Developer portal URL"),
  category: z.string().describe("e.g. 'Chat', 'Email & calendar', 'Dev tools'"),
  verdict: z.object({
    difficulty: Difficulty.describe(
      "easy = self-serve in minutes, no review; moderate = self-serve but real nuances or optional review; hard = mandatory review/verification for production; gated = blocked by payment, partnership or invite",
    ),
    headline: z.string().describe("One sentence a developer can act on"),
    timeToFirstToken: z.string().describe("Time until the developer can complete one OAuth flow with their own account"),
    timeToProduction: z
      .string()
      .describe("Time until any user can connect, including approval waits. Give a range and say what drives it."),
    review: Review.describe("Is provider review needed before arbitrary users can connect?"),
    cost: z.string().describe("Money needed, or 'Free'"),
  }),
  summary: z.string().describe("2-3 sentences: the path and the main thing that decides the timeline"),
  steps: z.array(StepSchema).describe("Ordered steps from zero to production, 6-14 steps"),
  requirements: z
    .array(z.string())
    .describe("What the developer must have before or during setup: accounts, domains, policies, videos, assessments"),
  nuances: z.array(z.string()).describe("Things that change the plan: scope tiers, token expiry, rate limits for unreviewed apps, org approval"),
  blockers: z
    .array(z.object({ symptom: z.string(), cause: z.string(), fix: z.string() }))
    .describe("Common errors or rejections and how to get past them"),
  agentCan: z.array(z.string()).describe("Concrete tasks an agent can do for the developer"),
  youTakeOver: z.array(z.string()).describe("Tasks that must be done by a human, and why"),
  evidence: z
    .array(
      z.object({
        claim: z.string(),
        status: EvidenceStatus.describe(
          "tested = observed directly in a setup attempt; sourced = stated in an official provider page; uncertain = from forums/blogs or inferred",
        ),
        source: z.string().optional(),
        note: z.string().optional(),
      }),
    )
    .describe("The load-bearing claims in this guide and how well each is supported"),
  sources: z.array(z.object({ title: z.string(), url: z.string() })),
  checkedOn: z.string().describe("ISO date the guide was researched"),
});

export type Guide = z.infer<typeof GuideSchema>;
export type Step = z.infer<typeof StepSchema>;

export type LibraryEntry = Guide & {
  slug: string;
  aliases: string[];
  /** How this guide was produced and checked, shown at the top of the page. */
  method: string;
};
