import type { LibraryEntry } from "../schema";

export const x: LibraryEntry = {
  slug: "x",
  aliases: ["x", "twitter", "x.com", "twitter.com", "developer.x.com"],
  method:
    "Read the X API pricing, OAuth 2.0 and app-settings docs on 6 Dec 2026 and opened the developer console in a signed-in browser up to the onboarding form. Nothing was submitted or bought.",
  name: "X (Twitter)",
  website: "https://developer.x.com",
  category: "Social",
  verdict: {
    difficulty: "gated",
    headline:
      "OAuth itself is standard PKCE, but every API call is paid: buy credits before your first real request.",
    timeToFirstToken: "20-30 min, after buying credits",
    timeToProduction: "Same day once paid; no app review. The constraint is budget, not approval.",
    review: "none",
    cost: "Pay-per-use credits bought upfront (e.g. $0.005 per post read, $0.015 per post created)",
  },
  summary:
    "Sign up in the developer console (describe your use case, accept the Developer Agreement), create an app, turn on OAuth 2.0 in its authentication settings and implement Authorization Code with PKCE. There is no review queue. What gates you is money: the API is pay-per-use and nothing meaningful runs until credits are bought.",
  steps: [
    {
      phase: "Register",
      title: "Sign up for a developer account",
      detail:
        "developer.x.com → sign in with the X account that will own the app → name the account, describe your use cases in plain language, accept the Developer Agreement and Policy.",
      owner: "you",
      effort: "10 min",
      link: "https://developer.x.com",
    },
    {
      phase: "Register",
      title: "Buy API credits",
      detail:
        "Pay-per-use: credits are purchased upfront and drawn per request (post read $0.005, user read $0.010, post create $0.015, post create with a URL $0.20, owned reads $0.001). Post reads are capped at 3M per month.",
      owner: "you",
      effort: "5 min",
      link: "https://docs.x.com/x-api/getting-started/pricing",
    },
    {
      phase: "Configure",
      title: "Create an app and enable OAuth 2.0",
      detail:
        "App → User authentication settings → Set up. Pick app type (Web App / confidential client, or Native App / public client), permissions (Read, Read and write, plus DMs), callback URI and website URL.",
      owner: "agent",
      effort: "10 min",
      link: "https://docs.x.com/fundamentals/authentication/oauth-2-0/overview",
    },
    {
      phase: "Build",
      title: "Implement Authorization Code with PKCE",
      detail:
        "Authorize at https://x.com/i/oauth2/authorize with code_challenge (S256); exchange at https://api.x.com/2/oauth2/token. Access tokens last 2 hours; request offline.access to get a refresh token.",
      owner: "agent",
      effort: "30-60 min",
      link: "https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code",
    },
    {
      phase: "Go live",
      title: "Budget and meter your calls",
      detail:
        "Estimate reads and writes per user per day and multiply by the per-request prices. Cache user lookups; a URL in a post costs 13× a plain post.",
      owner: "agent",
      effort: "1 hour",
    },
  ],
  requirements: [
    "An X account to own the developer account",
    "A written description of your use case",
    "A payment method and prepaid credits",
    "A callback URI and website URL",
  ],
  nuances: [
    "No app review, but nothing useful runs without credits.",
    "Access tokens expire in 2 hours; without the offline.access scope there is no refresh token.",
    "Posts that contain a URL cost far more to create ($0.20 vs $0.015).",
    "Post reads are capped at 3M per month regardless of credits.",
    "OAuth 1.0a still exists for some endpoints; OAuth 2.0 PKCE is the default for user context.",
  ],
  blockers: [
    {
      symptom: "402 / 'client-not-enrolled' or credits errors on the first call",
      cause: "No credits purchased, or balance exhausted",
      fix: "Buy credits in the developer console and retry",
    },
    {
      symptom: "Token expires after 2 hours and users must log in again",
      cause: "offline.access scope not requested",
      fix: "Add offline.access to the scope list and store the refresh token",
    },
    {
      symptom: "Write calls return 403",
      cause: "App permissions set to Read only",
      fix: "Change to Read and write in user authentication settings, then have users re-authorise",
    },
  ],
  agentCan: [
    "Draft the use-case description for the onboarding form",
    "Estimate monthly cost from expected reads and writes",
    "Implement PKCE, token refresh and per-request metering",
  ],
  youTakeOver: [
    "Accept the Developer Agreement (a legal commitment)",
    "Enter payment details and buy credits",
    "Decide the spending cap",
  ],
  evidence: [
    {
      claim: "Onboarding asks for an account name, a use-case description and acceptance of the Developer Agreement",
      status: "tested",
      note: "Observed in the signed-in developer console on 6 Dec 2026; nothing submitted.",
    },
    {
      claim: "Per-request prices and the 3M post-reads monthly cap",
      status: "sourced",
      source: "https://docs.x.com/x-api/getting-started/pricing",
      note: "Prices change; re-read before budgeting.",
    },
    {
      claim: "OAuth 2.0 Authorization Code with PKCE; access token 2 hours; offline.access for refresh",
      status: "sourced",
      source: "https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code",
    },
    {
      claim: "No review is required before other users can authorise",
      status: "uncertain",
      note: "No review step is documented and none appeared in onboarding, but we did not pay and take an app live to confirm.",
    },
    {
      claim: "OAuth 2.0 docs live at docs.x.com/resources/fundamentals/…",
      status: "uncertain",
      note: "Correction from the link check on 6 Dec 2026: those URLs now redirect (308) to docs.x.com/fundamentals/…, so this guide links the new paths.",
    },
  ],
  sources: [
    { title: "X API pricing", url: "https://docs.x.com/x-api/getting-started/pricing" },
    { title: "OAuth 2.0 overview", url: "https://docs.x.com/fundamentals/authentication/oauth-2-0/overview" },
    {
      title: "OAuth 2.0 Authorization Code with PKCE",
      url: "https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code",
    },
  ],
  checkedOn: "2026-12-06",
};
