# Agent Governance Scorecard

Phase 2B of the consulting delivery system. Public, no-login lead-gen tool
-- 15 yes/partial/no questions on production AI agent governance, scored
0-100, with a risk band, top-3-gaps callout, and two CTAs (book an audit
call, download the full findings by email).

## Scoring

Yes = 7 points, Partial = 3, No = 0. Max raw score 105, normalized to
0-100. Risk bands: 85-100 Low, 70-84 Medium, 50-69 High, below 50
Critical. All scoring logic lives in `lib/scoring.ts` -- pure functions,
fully unit tested, no dependency on the API layer or a database to verify.

## Running locally

```bash
npm install
cp .env.example .env.local   # fill in Supabase, Resend, Calendly, consulting URL
npm run dev
```

Apply `supabase/migrations/001_scorecard_schema.sql` to your Supabase
project before testing the score-submission flow end to end.

## Testing

```bash
npm test
```

## Design system

Follows THD Agentic Systems' base tokens (`app/globals.css`) -- background
`#070910`, primary blue, amber/green reserved for actual status meaning.
Space Grotesk for headings, IBM Plex Sans for body, JetBrains Mono for
data/progress indicators. This tool's audience (VPs Engineering/Platform
evaluating production AI governance) maps closest to Cloud Decoded's ICP,
so the visual personality leans the same way: precise, high-density,
command-center -- not a generic marketing-site quiz.

## Known platform constraint

LinkedIn's share dialog does not support pre-filling post text via URL
parameters (deprecated on their end, not a bug here) -- `LinkedInShareButton`
copies the suggested caption to the clipboard and opens the share dialog so
the visitor pastes it themselves, rather than silently building a link that
looks like it should pre-fill text but won't.

## PDF generation: pdfkit directly, not @react-pdf/renderer

The email-summary PDF (`lib/summary-pdf.ts`) uses pdfkit's own imperative
API. The first implementation used `@react-pdf/renderer` and failed on
every real request in production with `Minified React error #31: Objects
are not valid as a React child` -- root-caused with a full non-minified
stack trace against a local dev server, not guessed: Next's Route Handler
JSX resolution and `@react-pdf/renderer`'s custom reconciler didn't agree
on React element identity. Rewriting with pdfkit directly removes the
React reconciliation step entirely, so there's no dual-React-instance
class of bug to have. Also required an `outputFileTracingIncludes` entry
in `next.config.ts` -- pdfkit's font data loads via a dynamic require that
Next's automatic serverless file tracing doesn't follow, so the function
crashed with `MODULE_NOT_FOUND` until that path was force-included.

## Blocked: Resend domain not verified

`RESEND_FROM_ADDRESS` needs a domain that's actually verified in this
Resend account for the email-capture feature to work. Checked directly
against the Resend API (`GET /domains`) rather than assumed: **neither
`thdstack.com` nor `thdagentic.com` is verified** -- the only verified,
sending-enabled domain on this account is `showingsignal.thdstack.com`
(a different product, wrong to use here). This also means Nova's own
configured default (`nova@thdagentic.com`, in jarvis-decoded's config)
would fail the same way if it's ever actually been relied on. Until
`thdstack.com` (or another THD Agentic Systems domain) is added and
verified in the Resend dashboard, `/api/send-summary` will return a 502
with a clear error -- the code path itself is tested and correct, this is
purely an unfinished DNS/domain-verification step outside this repo.

## Deployment

Deploy to Vercel. Environment variables per `.env.example`. Domain:
Kelvin assigns a subdomain; until then this runs on Vercel's own generated
domain.

## NOVA integration notes

None yet -- this is a standalone public lead-gen tool with no NOVA hooks.
A future integration point would be surfacing new scorecard leads
(`scorecard_sessions` with a non-null `email`) into NOVA's lead pipeline,
matching Phase 8's marketing integration design -- not built in this phase.
