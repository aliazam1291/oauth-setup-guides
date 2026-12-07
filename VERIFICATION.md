# Verification

All five library guides were checked on 6 December 2026 in two ways: against the providers' own pages, and by attempting the first step of setup in a browser. Nothing was created, submitted or paid for.

## Setup attempts

| App | What I did | What I saw |
|---|---|---|
| GitHub | Opened `github.com/settings/applications/new` signed out | Redirected to sign-in. The form fields in the guide come from the docs, not a screen, and the guide says so. |
| Slack | Opened `api.slack.com/apps` → Create New App | The dialog offers "From a manifest" and "From scratch". Closed without creating. |
| Google | In a signed-in Cloud console, started Google Auth Platform → Get started | Wizard order: App information (name, support email) → Audience → Contact information → Finish. Stopped at the first page. |
| Zoom | Opened `marketplace.zoom.us/develop/create` signed out | Redirected to the Marketplace home page, not a sign-in page. |
| X | Opened the developer console signed in | Onboarding asks for an account name, a plain-language description of use cases and acceptance of the Developer Agreement. Not submitted. |

## Link check

Every URL in the five guides was fetched after writing. 33 of 39 returned 200. The other six:

- **Two X docs pages redirected (308).** `docs.x.com/resources/fundamentals/…` now lives at `docs.x.com/fundamentals/…`. **Corrected**: the guide links the new paths, and the move is recorded in its evidence table.
- **Four OAuth endpoints** (the token endpoints for GitHub, Zoom and X, and Zoom's authorize endpoint) failed a plain GET, because they expect POST or OAuth parameters. They appear in step text as endpoints to call, not pages to read. No change.

## What was learned or corrected while researching

- **Zoom docs 404.** A page I expected to cite, `developers.zoom.us/docs/distribute/sharing-private-apps/`, returned 404. The private-app limits are sourced from the distribution overview instead, and the 404 is listed in the guide's evidence as a correction.
- **Zoom review time is contested.** A Zoom developer blog post cites a 72-hour SLA per stage; forum threads report 10 weeks and more. The guide gives the range and marks the SLA *uncertain* rather than choosing one.
- **Google's "100 users" cap for unverified apps.** It is widely repeated and older Google pages said it, but I could not find it on a current Google page. Kept as *uncertain*, not stated as fact.
- **GitHub token expiry is changing.** From 5 January 2027, new OAuth apps support only expiring user tokens. This moved "build refresh handling now" into a step.
- **Slack's rate limit for unlisted apps** (since 29 May 2025: one request a minute and 15 objects on `conversations.history` and `conversations.replies`) changes Slack from "easy" to "moderate". Without it, Slack would look as simple as GitHub; with it, the Marketplace review becomes a real decision for anyone reading message history.
- **X needs money, not approval.** There is no review step in onboarding, but pay-per-use credits must be bought before real calls. The guide is rated *gated* for cost; the absence of review is marked *uncertain* because no app was taken live.

## What could not be verified

- No review queue was entered, so every review time is a stated maximum or a developer report.
- Signed-in screens for GitHub and Zoom were not seen.
- CASA assessment cost and duration for Google's restricted scopes are not published; the guide says "several weeks" because that is Google's wording.

## Live agent test runs (7 December 2026, production, Gemini 3.5 Flash Lite)

| App | Time | Pages read / probes | Result |
|---|---|---|---|
| Notion | ~20 s | 7 / 1 | 7 steps, 2 blockers; 5 sourced, 1 tested; 5/5 links OK |
| HubSpot | 38 s | 3 / 1 | Found that legacy private apps can no longer be created (26 Oct 2026); some old docs URLs 404, recorded as such |
| Shopify | ~30 s | 1-2 / 0 | 8 steps; review time recorded as "not published" |
| Spotify | ~30 s | 5 / 0 | Quota modes and extension review found; 5/5 links OK; share link renders |

What these runs changed in the agent:

- **Invented review times.** The first three guides all said production takes "1-3 days", a figure that appeared in none of the notes. The writer is now told to say "Review time not published" unless the notes give a time; reruns do.
- **Stopping early.** A small model tended to stop after one or two searches. If research ends with fewer than three pages read or no probe, it is sent back once with what is missing.
- **Search from a datacenter.** Keyless search engines throttle server IPs and answer with unrelated pages (LinkedIn profiles for "Notion OAuth"). Results are filtered to developer-looking pages that name the app, and the agent can read official docs directly.
- **Rate limits.** Gemini's free tier allows 15 requests a minute; research steps are capped and retries back off so one run stays inside it.

## Evidence totals in the library

| App | Tested | Sourced | Uncertain |
|---|---|---|---|
| GitHub | 1 | 4 | 1 |
| Slack | 1 | 4 | 1 |
| Google | 1 | 4 | 2 |
| Zoom | 1 | 2 | 2 |
| X | 1 | 2 | 3 |
