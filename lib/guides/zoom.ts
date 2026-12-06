import type { LibraryEntry } from "../schema";

export const zoom: LibraryEntry = {
  slug: "zoom",
  aliases: ["zoom", "zoom.us", "zoom marketplace", "marketplace.zoom.us"],
  method:
    "Read Zoom's app-type, OAuth and App Review pages on 6 Dec 2026 and opened marketplace.zoom.us/develop/create, which redirected to the Marketplace home page (signed out). One docs link we expected returned a 404; see evidence.",
  name: "Zoom",
  website: "https://marketplace.zoom.us/develop/create",
  category: "Video meetings",
  verdict: {
    difficulty: "hard",
    headline:
      "Building is quick, but any app used outside your own Zoom account must pass a three-part App Review, security testing included.",
    timeToFirstToken: "20-30 min",
    timeToProduction:
      "Your own account: same day (private app). Other accounts: after App Review. Zoom has cited a 72-hour SLA per stage; developers report weeks.",
    review: "required",
    cost: "Free",
  },
  summary:
    "Create a General app (user- or admin-managed) on the Zoom App Marketplace, add scopes and a redirect URL, and test with the development credentials. A private app only works for your own account. To let other accounts authorise, the app must be published (public or unlisted), which means passing App Review: completeness and branding, functionality and compliance, and a security review.",
  steps: [
    {
      phase: "Register",
      title: "Create a General app",
      detail:
        "marketplace.zoom.us → Develop → Build App → General App. Choose user-managed (each user authorises) or admin-managed (account admin installs for all).",
      owner: "you",
      effort: "5 min",
      link: "https://developers.zoom.us/docs/integrations/create/",
    },
    {
      phase: "Configure",
      title: "Set OAuth redirect URL and allow list",
      detail: "Basic Information → OAuth Redirect URL and OAuth Allow List. Development and production have separate client IDs and secrets.",
      owner: "agent",
      effort: "5 min",
    },
    {
      phase: "Configure",
      title: "Add the narrowest scopes",
      detail:
        "Scopes → Add scopes. Granular scopes (e.g. meeting:read:meeting) are preferred. Reviewers check least privilege, so each scope needs a reason.",
      owner: "agent",
      effort: "15 min",
      link: "https://developers.zoom.us/docs/integrations/oauth-scopes-overview/",
    },
    {
      phase: "Build",
      title: "Implement OAuth with development credentials",
      detail:
        "Authorize at https://zoom.us/oauth/authorize, exchange at https://zoom.us/oauth/token. Access tokens last 1 hour; rotate the refresh token you get back each time.",
      owner: "agent",
      effort: "30-60 min",
      link: "https://developers.zoom.us/docs/integrations/oauth/",
    },
    {
      phase: "Decide",
      title: "Choose private, unlisted or public",
      detail:
        "Private: your account only, no review. Unlisted: shareable by link, still reviewed. Public: listed in the Marketplace, reviewed. Beta testing via shareable link is allowed before publishing.",
      owner: "you",
      effort: "10 min",
      link: "https://developers.zoom.us/docs/distribute/",
    },
    {
      phase: "Review",
      title: "Prepare the submission",
      detail:
        "Listing details, privacy policy, terms, support URL, documentation URL, a technical design document, test credentials, and the scope justifications.",
      owner: "you",
      effort: "1-3 days",
      link: "https://developers.zoom.us/docs/distribute/app-review-process/",
    },
    {
      phase: "Review",
      title: "Pass the three review stages",
      detail:
        "Stage 1: completeness and branding. Stage 2: functionality, usability, compliance (reviewers use your test account). Stage 3: security review, including least-privilege scopes and OWASP Top 10 style testing.",
      owner: "provider",
      effort: "Days to weeks",
    },
    {
      phase: "Go live",
      title: "Publish and switch to production credentials",
      detail: "After approval, publish. Production client ID/secret replace the development ones; redirect URLs must match the production list.",
      owner: "you",
      effort: "15 min",
    },
  ],
  requirements: [
    "A Zoom account (developer role if it is a company account)",
    "Privacy policy, terms of use, support and documentation URLs",
    "A technical design document and test credentials for reviewers",
    "A deployed, reachable production environment for the security review",
  ],
  nuances: [
    "Private apps need no review but only work within your own Zoom account.",
    "Unlisted is not a way round review; it is still reviewed, just not listed.",
    "Development and production credentials are separate; production only works after approval.",
    "Refresh tokens rotate: store the new one from every refresh or the user is logged out.",
  ],
  blockers: [
    {
      symptom: "Users from another account get 'app not available' or 4700 invalid access",
      cause: "The app is still in development or private",
      fix: "Use beta testing for a few accounts; for everyone, publish through App Review",
    },
    {
      symptom: "Review bounced at the security stage",
      cause: "Over-broad scopes or findings from security testing",
      fix: "Drop unused scopes, fix the findings, attach evidence and resubmit",
    },
    {
      symptom: "invalid_grant on refresh",
      cause: "An old refresh token was reused after rotation",
      fix: "Persist the refresh token returned by every refresh call atomically",
    },
  ],
  agentCan: [
    "Map features to granular scopes and write the justification for each",
    "Draft the technical design document and test plan for reviewers",
    "Implement OAuth with rotating refresh tokens",
    "Pre-check the listing against the review checklist",
  ],
  youTakeOver: [
    "Sign in and create the app (Zoom account owner or developer role)",
    "Decide private vs unlisted vs public",
    "Provide test credentials and answer reviewer questions",
    "Fix security findings in production",
  ],
  evidence: [
    {
      claim: "Creating an app requires sign-in",
      status: "tested",
      note: "marketplace.zoom.us/develop/create redirected to the Marketplace home page while signed out, 6 Dec 2026.",
    },
    {
      claim: "Public and unlisted apps go through App Review; private apps do not",
      status: "sourced",
      source: "https://developers.zoom.us/docs/distribute/app-review-process/",
    },
    {
      claim: "Review covers completeness/branding, functionality/compliance and security (least privilege, security testing)",
      status: "sourced",
      source: "https://developers.zoom.us/docs/distribute/app-review-process/",
    },
    {
      claim: "Each review stage has a 72-hour SLA",
      status: "uncertain",
      source: "https://developers.zoom.us/blog/",
      note: "Cited in a Zoom developer blog post; Zoom developer forum threads describe reviews taking 10+ weeks. We report the range rather than pick one.",
    },
    {
      claim: "Docs page /docs/distribute/sharing-private-apps/ explains sharing private apps",
      status: "uncertain",
      note: "Correction: this URL returned 404 on 6 Dec 2026. The private-app limits are taken from the distribution overview instead.",
    },
  ],
  sources: [
    { title: "Create an app", url: "https://developers.zoom.us/docs/integrations/create/" },
    { title: "OAuth for Zoom apps", url: "https://developers.zoom.us/docs/integrations/oauth/" },
    { title: "OAuth scopes overview", url: "https://developers.zoom.us/docs/integrations/oauth-scopes-overview/" },
    { title: "Distribute your app", url: "https://developers.zoom.us/docs/distribute/" },
    { title: "App Review process", url: "https://developers.zoom.us/docs/distribute/app-review-process/" },
  ],
  checkedOn: "2026-12-06",
};
