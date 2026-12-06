import type { LibraryEntry } from "../schema";

export const google: LibraryEntry = {
  slug: "google",
  aliases: ["google", "gmail", "google workspace", "google calendar", "google drive", "google.com", "console.cloud.google.com"],
  method:
    "Read Google's OAuth consent, verification, restricted-scope and CASA pages on 6 Dec 2026, and walked the Google Auth Platform wizard in a signed-in Cloud console up to its first page. Nothing was created or submitted.",
  name: "Google (Gmail, Calendar, Drive)",
  website: "https://console.cloud.google.com/auth/overview",
  category: "Email & calendar",
  verdict: {
    difficulty: "hard",
    headline:
      "You get a token in 20 minutes, but Gmail's restricted scopes need verification plus a yearly third-party security assessment before strangers can connect.",
    timeToFirstToken: "20-30 min",
    timeToProduction:
      "Basic scopes: minutes to 3 business days (brand check). Sensitive scopes: weeks. Restricted Gmail/Drive scopes: several weeks to months, CASA assessment included.",
    review: "required",
    cost: "Free for Google; a CASA assessment may cost money depending on tier and assessor",
  },
  summary:
    "Create a Cloud project, configure the Google Auth Platform (branding, audience, data access) and an OAuth client. In Testing mode it works at once for listed test users, but refresh tokens die after 7 days. Going to production for anything beyond sign-in means verification, and for restricted scopes (most of Gmail and full Drive) an annual CASA security assessment.",
  steps: [
    {
      phase: "Register",
      title: "Create a Google Cloud project",
      detail: "console.cloud.google.com → New project. Use a company-owned organisation so the app survives staff changes.",
      owner: "you",
      effort: "3 min",
    },
    {
      phase: "Register",
      title: "Run the Google Auth Platform wizard",
      detail:
        "Google Auth Platform → Get started: App information (app name, user support email) → Audience (Internal or External) → Contact information → Finish. Choose External for any customer outside your Workspace.",
      owner: "you",
      effort: "5 min",
      link: "https://console.cloud.google.com/auth/overview",
    },
    {
      phase: "Configure",
      title: "Enable the APIs and pick scopes",
      detail:
        "Enable Gmail/Calendar/Drive API in the library, then Data Access → Add scopes. Check each scope's class: non-sensitive, sensitive or restricted. Prefer narrower ones (gmail.send over gmail.modify; drive.file over drive).",
      owner: "agent",
      effort: "15 min",
      link: "https://developers.google.com/identity/protocols/oauth2/scopes",
    },
    {
      phase: "Configure",
      title: "Create an OAuth client ID",
      detail: "Clients → Create client → Web application. Add authorised JavaScript origins and redirect URIs (exact match, HTTPS except localhost).",
      owner: "agent",
      effort: "5 min",
    },
    {
      phase: "Build",
      title: "Test with listed test users",
      detail:
        "Audience → add up to 100 test users. In Testing, refresh tokens for non-basic scopes expire after 7 days, so expect re-consent weekly while you build.",
      owner: "you",
      effort: "10 min",
    },
    {
      phase: "Go live",
      title: "Prepare domain, homepage and privacy policy",
      detail:
        "Verify the app's domain in Search Console. Homepage must be public and describe the app; privacy policy must be on the same domain and say how Google user data is used, matching the Limited Use requirements.",
      owner: "you",
      effort: "1-2 days",
      link: "https://support.google.com/cloud/answer/13464321",
    },
    {
      phase: "Review",
      title: "Publish and pass brand verification",
      detail:
        "Audience → Publish app. Branding is checked automatically (often minutes); otherwise typically 2-3 business days. Publish the verified branding within 7 days of approval.",
      owner: "provider",
      effort: "Minutes to 3 business days",
      link: "https://support.google.com/cloud/answer/13463073",
    },
    {
      phase: "Review",
      title: "Submit sensitive-scope verification",
      detail:
        "Verification Centre → justify each scope and upload a demo video showing the consent screen (with the client ID visible in the URL) and the feature using each scope.",
      owner: "you",
      effort: "1 day to prepare; review time varies",
      link: "https://support.google.com/cloud/answer/13461325",
    },
    {
      phase: "Review",
      title: "Pass the CASA assessment for restricted scopes",
      detail:
        "If a restricted scope's data reaches your servers, Google requires a Cloud Application Security Assessment through the App Defense Alliance, renewed every 12 months. Google says this can take several weeks.",
      owner: "provider",
      effort: "Several weeks, yearly",
      link: "https://support.google.com/cloud/answer/13465431",
    },
  ],
  requirements: [
    "A Google Cloud project, ideally under a company organisation",
    "A domain you can verify in Google Search Console",
    "Public homepage and a privacy policy on that domain",
    "For sensitive/restricted scopes: a demo video and written scope justifications",
    "For restricted scopes with server access: a CASA security assessment every year",
  ],
  nuances: [
    "Testing mode: refresh tokens for non-basic scopes expire after 7 days.",
    "Each Google account gets at most 100 live refresh tokens per client; older ones are silently revoked.",
    "Unverified external apps show an 'unverified app' screen and have a cap on new users (number not confirmed; see evidence).",
    "Internal apps (Workspace-only users) skip verification entirely, so a single-company tool may never need review.",
    "Scope class decides the path: non-sensitive (brand check), sensitive (verification), restricted (verification + CASA).",
  ],
  blockers: [
    {
      symptom: "Error 400: redirect_uri_mismatch",
      cause: "Redirect URI not registered exactly on the client",
      fix: "Add it under Clients → your client → Authorised redirect URIs; trailing slashes count",
    },
    {
      symptom: "invalid_grant a week into testing",
      cause: "Testing-mode refresh tokens expire after 7 days",
      fix: "Re-consent, or publish the app (production removes the 7-day expiry)",
    },
    {
      symptom: "'Google hasn't verified this app' warning",
      cause: "Sensitive or restricted scopes on an unverified external app",
      fix: "Submit verification; meanwhile users can click Advanced → continue",
    },
    {
      symptom: "Verification rejected for homepage or privacy policy",
      cause: "Policy on another domain, or it does not mention Google user data / Limited Use",
      fix: "Host the policy on the verified domain and add a section on Google user data",
    },
  ],
  agentCan: [
    "Classify every scope you need as non-sensitive, sensitive or restricted and suggest narrower ones",
    "Draft the privacy-policy section on Google user data and Limited Use",
    "Write the scope justifications for the Verification Centre",
    "Script the demo video shot list",
    "Implement the OAuth flow with refresh-token handling",
  ],
  youTakeOver: [
    "Own the Cloud project and click through the Auth Platform wizard (account owner)",
    "Verify the domain in Search Console (DNS access)",
    "Record the demo video and submit verification",
    "Contract a CASA assessor and fix any findings",
  ],
  evidence: [
    {
      claim: "Wizard order: App information → Audience → Contact information → Finish",
      status: "tested",
      note: "Observed in the Google Auth Platform 'Get started' flow on 6 Dec 2026; stopped at step 1.",
    },
    {
      claim: "Testing-mode refresh tokens expire in 7 days",
      status: "sourced",
      source: "https://developers.google.com/identity/protocols/oauth2#expiration",
    },
    {
      claim: "100 refresh tokens per Google account per client",
      status: "sourced",
      source: "https://developers.google.com/identity/protocols/oauth2#expiration",
    },
    {
      claim: "Brand verification is often automated; otherwise 2-3 business days; publish within 7 days",
      status: "sourced",
      source: "https://support.google.com/cloud/answer/13463073",
    },
    {
      claim: "Restricted scopes with server access need an annual CASA assessment that can take several weeks",
      status: "sourced",
      source: "https://support.google.com/cloud/answer/13465431",
    },
    {
      claim: "Unverified external apps have a new-user cap of 100",
      status: "uncertain",
      note: "Widely repeated, and older Google docs said so; we could not find it on a current Google page on 6 Dec 2026.",
    },
    {
      claim: "CASA cost",
      status: "uncertain",
      note: "Depends on tier and assessor; not published by Google.",
    },
  ],
  sources: [
    { title: "Using OAuth 2.0 to access Google APIs", url: "https://developers.google.com/identity/protocols/oauth2" },
    { title: "OAuth 2.0 scopes for Google APIs", url: "https://developers.google.com/identity/protocols/oauth2/scopes" },
    { title: "Brand verification", url: "https://support.google.com/cloud/answer/13463073" },
    { title: "Sensitive scope verification", url: "https://support.google.com/cloud/answer/13461325" },
    { title: "Restricted scope verification", url: "https://support.google.com/cloud/answer/13465431" },
    { title: "App homepage and privacy policy requirements", url: "https://support.google.com/cloud/answer/13464321" },
  ],
  checkedOn: "2026-12-06",
};
