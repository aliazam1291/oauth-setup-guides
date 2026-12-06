import type { LibraryEntry } from "../schema";

export const slack: LibraryEntry = {
  slug: "slack",
  aliases: ["slack", "slack.com", "api.slack.com"],
  method:
    "Read Slack's OAuth v2, manifest, Marketplace and rate-limit pages on 6 Dec 2026, and opened api.slack.com/apps to see the create dialog. No app was created.",
  name: "Slack",
  website: "https://api.slack.com/apps",
  category: "Chat",
  verdict: {
    difficulty: "moderate",
    headline:
      "An installable app takes an hour. The catch is distribution: unless you list in the Marketplace, two history APIs drop to one request a minute.",
    timeToFirstToken: "20-40 min",
    timeToProduction:
      "Same day if you distribute without listing (rate-limited). With a Marketplace listing: up to 10 business days preliminary review plus up to 10 weeks functional review.",
    review: "optional",
    cost: "Free",
  },
  summary:
    "Create the app from a manifest, add bot and user scopes, set an HTTPS redirect URL and turn on public distribution. Any workspace can then install it. The timeline is decided by whether you need the Marketplace: unlisted commercial apps are capped on conversations.history and conversations.replies, and listing needs 10 active workspaces and a review measured in weeks.",
  steps: [
    {
      phase: "Register",
      title: "Create a new app from a manifest",
      detail:
        "At api.slack.com/apps choose Create New App → From a manifest, pick a development workspace and paste YAML or JSON with the app's name, scopes and redirect URLs. 'From scratch' works too but the manifest is versionable.",
      owner: "agent",
      effort: "10 min",
      link: "https://api.slack.com/reference/manifests",
    },
    {
      phase: "Configure",
      title: "Choose bot scopes and user scopes",
      detail:
        "Bot token scopes go in `scope`, user token scopes in `user_scope` on the authorize URL. Ask only for what you call. Scopes are additive: reinstalling with fewer does not remove those already granted.",
      owner: "agent",
      effort: "15 min",
      link: "https://api.slack.com/authentication/oauth-v2",
    },
    {
      phase: "Configure",
      title: "Add HTTPS redirect URLs",
      detail:
        "OAuth & Permissions → Redirect URLs. Slack requires HTTPS, so use a tunnel (ngrok, Cloudflare Tunnel) for local testing.",
      owner: "agent",
      effort: "5 min",
    },
    {
      phase: "Build",
      title: "Implement OAuth v2 install flow",
      detail:
        "Send users to https://slack.com/oauth/v2/authorize with client_id, scope, user_scope, redirect_uri and state; exchange the code with oauth.v2.access. Store the bot token per workspace (team.id), not per user.",
      owner: "agent",
      effort: "30-60 min",
      link: "https://api.slack.com/authentication/oauth-v2",
    },
    {
      phase: "Go live",
      title: "Activate public distribution",
      detail:
        "Manage Distribution → complete the checklist (remove hard-coded info, add redirect URL, use HTTPS) → Activate Public Distribution. Other workspaces can now install via your Add to Slack button.",
      owner: "you",
      effort: "10 min",
      link: "https://api.slack.com/start/distributing",
    },
    {
      phase: "Decide",
      title: "Check whether the history rate limit hurts you",
      detail:
        "Since 29 May 2025, commercially distributed apps outside the Marketplace get 1 request/min on conversations.history and conversations.replies, max 15 objects. Internal (single-workspace) apps are unaffected. If you read message history at scale, you need the Marketplace.",
      owner: "you",
      effort: "15 min",
      link: "https://api.slack.com/changelog/2025-05-terms-rate-limit-update-and-faq",
    },
    {
      phase: "Review",
      title: "Meet Marketplace entry requirements",
      detail:
        "At least 10 active workspaces installed, a demo video, test accounts or a sandbox, privacy policy, support page, and the listing copy and images.",
      owner: "you",
      effort: "1-3 weeks to gather (10 installs is the slow part)",
      link: "https://api.slack.com/slack-marketplace/guidelines",
    },
    {
      phase: "Review",
      title: "Submit and wait for review",
      detail:
        "Preliminary review up to 10 business days, functional review up to 10 weeks for a new app (6 weeks for resubmissions). Rejections come with notes; resubmissions restart the functional clock.",
      owner: "provider",
      effort: "2-12 weeks",
      link: "https://api.slack.com/slack-marketplace/review-guide",
    },
  ],
  requirements: [
    "A Slack workspace to develop in (any free workspace works)",
    "An HTTPS redirect URL (a tunnel is fine for local work)",
    "For Marketplace: 10+ active workspaces, a demo video, test credentials, privacy policy and support URL",
  ],
  nuances: [
    "Bot scopes and user scopes are requested separately (`scope` vs `user_scope`) and return two different tokens.",
    "Scopes accumulate across reinstalls; you cannot shrink them by asking for fewer.",
    "Unlisted commercial apps: conversations.history and conversations.replies limited to 1 request/min, 15 objects, since 29 May 2025. Internal apps are exempt.",
    "Marketplace is optional for distribution but required to escape that limit.",
  ],
  blockers: [
    {
      symptom: "bad_redirect_uri during install",
      cause: "The redirect_uri is not listed, or is plain HTTP",
      fix: "Add the exact HTTPS URL under OAuth & Permissions → Redirect URLs",
    },
    {
      symptom: "ratelimited on conversations.history with a 60s Retry-After",
      cause: "The app is commercially distributed but not in the Marketplace",
      fix: "Back off and cache; long term, list in the Marketplace or keep the app internal to one workspace",
    },
    {
      symptom: "Marketplace submission button disabled",
      cause: "Fewer than 10 active workspace installs",
      fix: "Run a design-partner programme first; installs must be active, not test workspaces",
    },
    {
      symptom: "missing_scope after adding a feature",
      cause: "The workspace installed before the new scope existed",
      fix: "Send the admin through the install flow again with the new scope",
    },
  ],
  agentCan: [
    "Write the app manifest (name, scopes, redirect URLs, event subscriptions)",
    "Pick the minimal bot vs user scope split from the endpoints you call",
    "Implement oauth.v2.access and per-workspace token storage",
    "Draft Marketplace listing copy and the review checklist answers",
  ],
  youTakeOver: [
    "Sign in to a workspace and create the app (needs a Slack login)",
    "Activate public distribution (an account decision)",
    "Recruit the 10 active workspaces and record the demo video",
    "Respond to reviewer feedback",
  ],
  evidence: [
    {
      claim: "Create dialog offers 'From a manifest' and 'From scratch'",
      status: "tested",
      note: "Observed at api.slack.com/apps → Create New App on 6 Dec 2026; closed without creating.",
    },
    {
      claim: "OAuth v2 uses `scope` for bot and `user_scope` for user tokens; redirect must be HTTPS",
      status: "sourced",
      source: "https://api.slack.com/authentication/oauth-v2",
    },
    {
      claim: "Unlisted commercial apps limited to 1 req/min and 15 objects on two history methods since 29 May 2025",
      status: "sourced",
      source: "https://api.slack.com/changelog/2025-05-terms-rate-limit-update-and-faq",
    },
    {
      claim: "Marketplace needs 10+ active workspaces",
      status: "sourced",
      source: "https://api.slack.com/slack-marketplace/guidelines",
    },
    {
      claim: "Review: preliminary up to 10 business days; functional up to 10 weeks new, 6 weeks resubmission",
      status: "sourced",
      source: "https://api.slack.com/slack-marketplace/review-guide",
      note: "These are Slack's stated maxima, not observed times.",
    },
    {
      claim: "Gathering 10 active installs takes 1-3 weeks",
      status: "uncertain",
      note: "Our estimate; depends entirely on your design partners.",
    },
  ],
  sources: [
    { title: "Installing with OAuth (v2)", url: "https://api.slack.com/authentication/oauth-v2" },
    { title: "App manifests", url: "https://api.slack.com/reference/manifests" },
    { title: "Distributing your app", url: "https://api.slack.com/start/distributing" },
    { title: "Marketplace guidelines", url: "https://api.slack.com/slack-marketplace/guidelines" },
    { title: "Marketplace review guide", url: "https://api.slack.com/slack-marketplace/review-guide" },
    { title: "Rate limit update FAQ (May 2025)", url: "https://api.slack.com/changelog/2025-05-terms-rate-limit-update-and-faq" },
  ],
  checkedOn: "2026-12-06",
};
