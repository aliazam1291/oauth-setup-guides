import type { LibraryEntry } from "../schema";

export const github: LibraryEntry = {
  slug: "github",
  aliases: ["github", "github.com", "gh"],
  method:
    "Read GitHub's OAuth app docs end to end on 6 Dec 2026 and opened the registration page. The page redirected to sign-in, so the form fields are from the docs, not a screen.",
  name: "GitHub",
  website: "https://github.com/settings/developers",
  category: "Dev tools",
  verdict: {
    difficulty: "easy",
    headline: "Self-serve in about ten minutes. No review, and the only real decision is OAuth App vs GitHub App.",
    timeToFirstToken: "10-15 min",
    timeToProduction: "Same day. No provider review; GitHub Marketplace listing is optional.",
    review: "none",
    cost: "Free",
  },
  summary:
    "Register an OAuth app under a user or organisation, set the callback URL, generate a client secret and run the authorization-code flow. Nothing waits on GitHub. What can stall a launch is a customer's organisation blocking unapproved OAuth apps, which only that organisation's owner can lift.",
  steps: [
    {
      phase: "Decide",
      title: "Choose OAuth App or GitHub App",
      detail:
        "GitHub recommends a GitHub App: fine-grained permissions, per-repository install, short-lived tokens. Pick an OAuth App only if you need to act as the user across everything they can reach.",
      owner: "you",
      effort: "10 min",
      link: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps",
    },
    {
      phase: "Register",
      title: "Open Developer settings → OAuth apps → New OAuth App",
      detail:
        "Register under an organisation rather than a personal account if the app belongs to a company, so it survives people leaving. The button reads 'Register a new application' the first time.",
      owner: "you",
      effort: "1 min",
      link: "https://github.com/settings/applications/new",
    },
    {
      phase: "Register",
      title: "Fill name, homepage URL and callback URL",
      detail:
        "Application name, Homepage URL (full URL), optional description, Authorization callback URL. Up to 10 callback URLs, so add local and production now. Everything here is public, so no internal URLs.",
      owner: "agent",
      effort: "3 min",
    },
    {
      phase: "Register",
      title: "Leave 'Expire user access tokens' on",
      detail:
        "It is on by default. Apps registered from 5 Jan 2027 cannot turn it off, so build refresh-token handling now. Tick 'Enable Device Flow' only for CLIs or devices without a browser.",
      owner: "you",
      effort: "1 min",
    },
    {
      phase: "Register",
      title: "Generate a client secret and store it",
      detail: "Shown once. Put it in your secret manager. The client ID is not secret.",
      owner: "you",
      effort: "2 min",
    },
    {
      phase: "Build",
      title: "Implement the authorization-code flow",
      detail:
        "Redirect to https://github.com/login/oauth/authorize with client_id, redirect_uri, scope and state; exchange the code at https://github.com/login/oauth/access_token. Request the narrowest scopes: 'repo' is full read/write to private code.",
      owner: "agent",
      effort: "30-60 min",
      link: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps",
    },
    {
      phase: "Go live",
      title: "Test against an organisation with access restrictions",
      detail:
        "If a customer's org has OAuth app access restrictions on, their org data is invisible to your app until an owner approves it. Users can request approval from the consent screen. Tell customers this up front.",
      owner: "you",
      effort: "15 min",
      link: "https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions",
    },
  ],
  requirements: [
    "A GitHub account (an organisation account if the app is a company's)",
    "A public homepage URL and an HTTPS callback URL",
    "Somewhere safe to keep the client secret",
  ],
  nuances: [
    "OAuth App scopes are coarse ('repo' = all private repositories). If customers will balk at that, use a GitHub App.",
    "New apps registered from 5 Jan 2027 only support expiring user access tokens.",
    "A user or organisation can own up to 100 OAuth apps.",
    "Organisations with OAuth app access restrictions block your app until an owner approves it, so plan for the request.",
  ],
  blockers: [
    {
      symptom: "redirect_uri_mismatch on the callback",
      cause: "The redirect_uri sent does not match one of the registered callback URLs",
      fix: "Add the exact URL (scheme, host, port, path) as one of the up to 10 callback URLs",
    },
    {
      symptom: "API returns no repositories for a customer's organisation",
      cause: "The organisation has OAuth app access restrictions enabled",
      fix: "Ask the user to request access from the authorisation page; an org owner approves it in Settings → Third-party access",
    },
    {
      symptom: "Lost the client secret",
      cause: "It is only shown once",
      fix: "Generate a new one in the app settings and rotate it in your deploy",
    },
  ],
  agentCan: [
    "Draft the registration values (name, homepage, callback URLs for every environment)",
    "Pick the narrowest scope set from the API calls your product makes",
    "Write the authorize/token-exchange code and refresh handling",
    "Draft the customer-facing note on requesting org approval",
  ],
  youTakeOver: [
    "Sign in and click Register: GitHub requires the account owner",
    "Generate and store the client secret",
    "Decide OAuth App vs GitHub App, which is a product decision about trust",
  ],
  evidence: [
    {
      claim: "Registration fields: name, homepage URL, description, callback URL (up to 10), device flow, expiring tokens",
      status: "sourced",
      source: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app",
    },
    {
      claim: "No review is needed to let any GitHub user authorise the app",
      status: "sourced",
      source: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app",
      note: "The docs describe no approval step between Register and use.",
    },
    {
      claim: "From 5 Jan 2027 new apps only support expiring user tokens",
      status: "sourced",
      source: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app",
    },
    {
      claim: "Org access restrictions block unapproved OAuth apps until an owner approves",
      status: "sourced",
      source: "https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions",
    },
    {
      claim: "The registration page needs a signed-in GitHub account",
      status: "tested",
      note: "Opening github.com/settings/applications/new while signed out redirected to the login page.",
    },
    {
      claim: "Whole setup takes 10-15 minutes",
      status: "uncertain",
      note: "An estimate from the number of fields and steps; not timed end to end because the test browser was signed out.",
    },
  ],
  sources: [
    { title: "Creating an OAuth app", url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app" },
    { title: "Authorizing OAuth apps", url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps" },
    {
      title: "About OAuth app access restrictions",
      url: "https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions",
    },
  ],
  checkedOn: "2026-12-06",
};
