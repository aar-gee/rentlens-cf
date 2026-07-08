# Changelog

All notable changes to RentLens are documented here. Format follows
[Keep a Changelog](https://keepachangelog.com/); versions follow
[SemVer](https://semver.org/). Each release is git-tagged (`vX.Y.Z`).

## [Unreleased]

## [0.4.0] — 2026-07-08

### Fixed

- Submit moderation edge-case cleanup: if a contributor types an existing
  society name but doesn't click the autocomplete row, the server now
  reconciles that exact typed name/alias back to the canonical society instead
  of creating a bogus pending-society queue item. Also, rejecting a
  pending-society queue row no longer silently rejects its linked submissions;
  duplicate cleanup and submission moderation are now separate actions.

## [0.3.0] — 2026-06-14

### Added

- Indexable locality landing pages at `/societies/area/{slug}` (e.g.
  `/societies/area/whitefield`) targeting "2 & 3 BHK rent in {locality}"
  long-tails: keyworded `<title>`/H1, locality-scoped `CollectionPage` JSON-LD,
  and a filtered society grid. Added to `sitemap.xml`, and the directory's area
  filter chips now link to these pages (internal links so they get crawled)
  instead of the `?area=` query form (which canonicalizes to `/societies`, so
  no duplicate content). Unknown locality slugs 404.
- Long-tail SEO on society pages: keyword-bearing `<title>`
  (`{name} rent: 2 & 3 BHK, {locality} — RentLens`), a keyworded summary
  heading, and `FAQPage` JSON-LD answering the queries renters actually type
  (validated via Google autocomplete) — per-BHK rent, maintenance charges, and
  deposit. Includes an honest *negative* answer for absent inventory ("Is there
  a 1 BHK for rent in {name}?" → these premium societies were built around 2/3
  BHK, so 1 BHK is rare-to-nonexistent), which the listing portals can't give
  and which is eligible for Google AI Overviews / FAQ rich results. All wording
  reads off provenance so estimates never read as resident-reported. The
  maintenance Q is omitted when a society's derived ₹/sq-ft is implausible
  (> ₹12), so we never publish a wrong figure into structured data.
- 20 new societies (catalog 36 → 56) for nine builders that previously had zero
  coverage despite being on the curated roster: Tata Housing, Birla Estates, L&T
  Realty, Mahindra Lifespaces, Assetz Property Group, Sumadhura Group, Bhartiya
  City, Century Real Estate, and Sterling Developers. All are completed,
  occupied, ready-to-move communities (under-construction projects deliberately
  excluded). Rents are asking-derived from current listings, so every new
  society is `provenance='estimated'`. Adds 9 new localities — Banashankari,
  Jalahalli, Arekere/Bannerghatta Road, Hebbal, Yeshwanthpur, Rachenahalli,
  Hoodi, Yelahanka, Dasanapura — breaking the catalog out of the East/ORR
  cluster (12 → 22 localities). Lodha stays uncovered: it is a 2024+ Bengaluru
  entrant with no completed stock yet. Migration 0018; 43 sourced rent
  observations land in `rent_observations`.
- Round 2 of the same expansion (migration 0019): 42 more occupied societies
  (catalog 56 → 98). Adds the five previously-zero-coverage tier-B builders —
  Gopalan, Concorde, Casagrand, Provident, Shriram — and deepens the
  under-represented tier-A builders (Prestige, Sobha, Brigade, Godrej,
  Puravankara), all with completed, occupied stock only. After this, every
  curated builder has catalog coverage except Lodha (no delivered Bengaluru
  project yet). Localities grow 22 → 42, reaching Electronic City, JP Nagar,
  Kanakapura Road, Rajajinagar, Hennur, Budigere, KR Puram and more; 91 sourced
  rent observations added. Two ultra-luxury / serviced-leaning outliers (Bhartiya
  Leela Residences, Embassy Lake Terraces) were deliberately held out so they
  don't distort catalog medians.

### Fixed

- Data-integrity corrections from an adversarial QA + audit pass over the new
  expansion data and the original seed catalog (migration 0020 + regenerated
  0018/0019):
  - Concorde Silicon Valley re-typed as a villa/plotted township (its "2BHK
    apartment" data was entirely conflated neighbouring societies); 2BHK row
    dropped, 3BHK re-based on villas.
  - Casagrand Royce 3BHK fixed (the seeded ₹38k was mis-scraped from a different
    Hoodi society, Srimitra Symphony; corrected to ~₹50k).
  - Gopalan Atlantis 3BHK (₹72k → ₹55k) and Century Saras (2BHK dropped, 3BHK
    ₹32k → ₹28k) revised down; minor nudges to Tata New Haven, Purva Venezia,
    Sobha Arena, Provident Sunworth.
  - Original-seed locality fixes: Adarsh Park Heights (→ Gunjur), Prestige Misty
    Waters (→ Hebbal), DivyaSree 77 Place (→ Yemalur), Salarpuria Sattva GreenAge
    (→ Bommanahalli).
  - Total Environment After the Rain: removed a fabricated ₹2L "3BHK" headline —
    it is a 4BHK-villa-only project with no 3BHK (flagged for a keep/relabel/remove
    decision).
- Step 1 submit buttons no longer dead after returning from email verification.
  The verified-state "Use different" control and the pending-state inline
  code-entry form were each wrapped in their own `<form>` nested inside the
  outer `<form action="/submit/step1">`. Per HTML5, the inner `</form>`
  closes the outer form, orphaning the "Continue" and "Submit only minimum
  data" buttons — clicks did nothing. Helper forms are now declared as
  siblings of the step1 form, and the inner controls reference them via the
  `form="..."` attribute.
- Step 1 email-nudge warning no longer references "forwarding intros" — that
  feature lives on Step 3 and was meaningless to a user still on Step 1.

### Removed

- Two low-quality contributor-created societies — MC FORTUNE and Millennium
  Habitat — and their full footprint: pending reports, pending-society rows, and
  the orphan "MC Builders" builder (migration 0017). They were thin, data-less
  pages flagged in Search Console (discovered-not-indexed). The live catalog is
  now 36 societies, all `provenance='estimated'`.

## [0.2.0] — 2026-05-31

### Added

- Honesty pipeline: real reports now flow into the catalog (RENT-tbhkjjfy).
  (A) Society detail pages are D1-backed — curated pages overlay the live DB row,
  and every non-curated society with grounded medians now renders the same honest
  estimate detail (per-BHK cards + maintenance/deposit from rent_observations)
  instead of a bare "not enough reports" page, so detail matches the browse cards. (B) Submissions are
  publishable: admin Publish/Reject on the submissions queue; publishing
  recomputes the society's per-BHK medians/ranges + report_count from published
  non-spam reports and promotes provenance to `resident` once ≥3 reports exist
  (`RESIDENT_THRESHOLD`), at which point the page switches to the real
  "what residents pay" variant. Below threshold it stays an estimate.
- Corrected two mis-seeded societies (RENT-dqfzfbeq). "Salarpuria Sattva Magnus"
  (a Hyderabad project, not in Bengaluru) renamed to Sattva Magnificia +
  relocated to Mahadevapura, old slug 301-redirected; "Prestige Sunrise Park"
  relocated from Bellandur to its real Electronics City Phase 1 — both with
  grounded asking rent.
- Grounded asking-rent dataset wired into the catalog (RENT-dqfzfbeq).
  New `rent_observations` table (per-society/BHK asking low/median/high +
  maintenance + deposit + listing-count basis + confidence + sources),
  seeded from `seed/rent-observations.csv` (generator
  `gen-rent-observations.ts`) with 58 web-researched observations across 34
  societies. Society headline medians/ranges now reflect current listings and
  flip to `provenance='estimated'`. Data-integrity corrections: fabricated
  2BHK numbers NULLed on 10 villa/3BHK-only societies; mis-seeded localities
  fixed (Brigade Caladium→Hebbal, After The Rain & Northridge→Yelahanka). Two
  unconfirmed seed rows flagged for review (not auto-changed).
- Spelling-tolerant search (RENT-wmnahjaj). `/search` autocomplete now matches
  through typos and word-order/spacing differences via normalized tokens +
  trigram Dice + Levenshtein (`src/lib/fuzzy.ts`), ranked by match quality,
  and extends the match surface to locality + builder (was name+aliases
  substring only). "sobha dreem acres", "embassy pristne" now resolve. The
  search box is now also on the `/societies` browse page, not just the homepage.
- Paginated `/societies` browse grid (RENT-uwfksoeg). First 24 cards
  server-rendered, the rest infinite-scroll via an HTMX `revealed` sentinel
  hitting `GET /societies/page?offset=`; JSON-LD ItemList capped at 50
  (sitemap remains the full SEO surface). Keeps the catalog page fast as
  societies grow.
- Society waitlist + share-after-submit (RENT-swwqpyth). Sparse society
  pages now carry a "get notified when this society has data" email
  capture (HTMX inline, honeypot + per-IP daily cap for anti-spam, no
  Turnstile). Stored in a new `waitlist` table (migration 0011) deduped
  per (email, society). Admin gets a **Waitlist** queue (grouped by
  society, most-demanded first) with a one-click **Notify** that emails
  every un-notified subscriber the "now has data" mail, stamps them
  notified, and writes an `admin_actions` audit row. Separately, the
  /submit/success page's weak mailto-only share is upgraded to a proper
  WhatsApp / X / email share block (reuses the ShareButtons component) —
  caught at the moment the contributor is most engaged.

- Marketing & growth surface (RENT-hwyzauyd epic). Discoverability:
  `/sitemap.xml` (static pages + every published society + notes, with
  `<lastmod>`) and a host-aware `/robots.txt` — `Allow: /` + sitemap only
  on the canonical host `rentlens.fyi`, `Disallow: /` on staging/preview
  (`src/lib/seo.ts`). Real 1200×630 branded Open Graph share image
  replacing the blank stub (`scripts/gen-og.mjs`), plus og:image
  dimensions/alt + og:locale meta. Conversion: homepage stat band now
  reads live D1 aggregates (reports/societies/areas) instead of hardcoded
  numbers; a new `/societies` browse index (most-reported first, reused
  card grid, CollectionPage JSON-LD) wired into the dead "Browse all"
  links + header nav. New `/about` page (origin + trust story, provenance
  tiers explained). Zero-JS share row (WhatsApp/X/email) on society pages.
  On-site `/notes` blog (TS-module posts, Article JSON-LD) with a launch
  post on asking-vs-actual Bengaluru rents. (RENT-dbimvled, -bbseylts,
  -xjsckcob, -jritchmx, -tpfunlby, -aruxinbc.)
- Builders roster expansion + enrichment (RENT-vuidxkts). New canonical
  source of truth `seed/builders.csv` + generator `gen-builders-roster.ts`
  emit migration `0012_builders_roster.sql` (replaces the stale hand-curated
  array in `gen-builders.ts` as the roster's authority). Roster grows to 30
  web-validated Bengaluru builders (19 tier-A featured, 11 tier-B searchable);
  new tier-A entrants Sumadhura, Sterling, Bhartiya City, Lodha, Birla Estates.
  Builders gain `website_url` / `logo_url` (faithful display) and
  `delivery_risk` / `risk_note` (trust signal). New `builder_aliases` table so
  renamed builders and sub-brands resolve to the canonical row.
- Inline rental-agreement upload on Step 1 of /submit
  (RENT-tscofnqc completion). New POST `/submit/stage-proof` accepts a
  multipart file, writes to R2 under `staged/<rand>.<ext>`, and returns
  the R2 key as JSON. STAGE_PROOF_SCRIPT (client-side) hooks the file
  input on Step 1: downscales images via canvas, uploads via fetch on
  pick, writes the returned key into a hidden `staged_proof_key` input.
  Step1Hidden ferries the key through Step 2 → 3; buildSubmission
  promotes it to `proof_upload_key` on persist (defense: only accepts
  keys prefixed with `staged/`, rejecting hand-crafted forms that try to
  point at arbitrary R2 paths). Per-IP rate cap of 10 stage uploads/24h
  (counts both inline + late paths). Content-Length pre-check at 600 KB.
  Lifecycle rule on `staged/` prefix auto-purges orphans after 1 day so
  abandoned form sessions don't accumulate storage cost.
- Admin proof viewer at `<prefix>/proof/<id>/view`. HTML wrapper around
  the existing raw-stream endpoint: shows submission context (society,
  locality, rent, signals), an inline preview (`<img>` for images,
  `<embed>` for PDFs, fallback message for unrecognized types), and a
  raw-download link. Submissions table's "proof" badge now links to it
  ("proof →"). Uses R2 `head()` to read content-type without streaming
  the body (cheap Class-B op).
- Optional rental-agreement proof upload (RENT-tscofnqc /
  RENT-ngelwosv). New R2 bucket `rentlens-proofs` (staging:
  `rentlens-proofs-staging`) bound as `env.PROOFS`. Migration 0010
  adds `proof_upload_key` + `proof_upload_token` to submissions.
  `/proof/<token>` page accepts a single file (JPG / PNG / WebP /
  HEIC / PDF, 500 KB max); client-side image downscale via canvas
  keeps phone photos under the cap. Ack/proof-prompt email
  (levels.fyi-style copy: thanks, here's what we got, optional
  proof link) sent automatically when the contributor gave us an
  email + isn't spam-flagged + didn't upload inline. Success page
  also shows "Add a rental agreement →" link. Admin: `hasProof`
  badge per row + `Proofs` stat-bar count + JSON summary field +
  `PRF` column in `scripts/recent-subs.sh`. Admin proof viewer at
  `<prefix>/proof/<sub_id>` streams the R2 object behind basic-auth.

  Cost-control: spam-flagged submissions get no token (no upload
  surface, no R2 writes from them). Pre-`parseBody` Content-Length
  check rejects > 600 KB requests at 413. Per-IP daily cap of 5
  successful uploads. Turnstile gate on the upload POST. Single-use
  via hasProof check (token stays for friendly re-render on refresh
  but second POST short-circuits before R2). R2 lifecycle: prod
  auto-purges objects > 90 days, staging > 30 days.
- Area-mismatch flag (RENT-plvqhfmz). Surfaces in admin /submissions
  (red "area mismatch" badge per row + an "Area MM" count in the stats
  bar), in the JSON API (`row.areaMismatch` + `summary.area_mismatch`),
  and in `scripts/recent-subs.sh` (AMM marker + summary line). Computed
  at query time via LEFT JOIN against societies — true when the
  submission's society_slug points at a real catalog row AND the typed
  locality differs from that slug's canonical locality (case- and
  whitespace-insensitive). No new column, no migration. Doesn't reject
  the report — just a triage signal that the contributor may have
  picked the wrong society or the catalog locality is stale.
- "What we got" summary panel on /submit/success (user request
  2026-05-31). Closes RENT-eqqnvnce — the receipt is on-page instead of
  by email. Shows society/locality, BHK + sqft + furnishing, rent +
  maintenance + (when present) deposit + floor band. Indian-grouping
  rupee format (₹62,000). Renders on both the inline post-submit render
  AND the refresh-safe `/submit/success?id=` URL — `getSubmissionById`
  now returns the unit fields too.
- Submission visibility surfaces (user request 2026-05-31). Three new
  things: (1) ntfy push on every fresh submission via `notifySubmission()`
  — fire-and-forget through the existing NTFY_TOPIC; spam-flagged rows
  push at "low" priority so they don't crowd attention; (2) admin HTML
  browse at `<prefix>/submissions` with `?since=` (relative like `24h`
  / `7d` or an absolute SQLite-shaped datetime), `?status=`, `?spam=`
  filters; the page shows a stats bar + a compact one-row-per-submission
  table with verify/spam/pending-link badges; (3) AI / dev triage
  surfaces — admin JSON API at `<prefix>/api/submissions` (same filters)
  returning `{since, filters, count, summary{by_status,by_spam,by_verify,
  new_society,new_area}, rows[]}`, plus `scripts/recent-subs.sh` that
  wraps `wrangler d1 execute` so neither HTTP creds nor the admin URL
  prefix are needed (only the wrangler / CF API token already on the
  machine).
- Silent per-email + per-IP spam control (RENT-okskjmao). New `spam_flag`
  and `ip_address` columns on `submissions`. `spam_flag` flips to 1 when
  EITHER (a) the contributor's `help_contact` has already posted ≥ 5
  reports in the last 7 days, OR (b) the client IP (from CF-Connecting-IP,
  with X-Forwarded-For leftmost as fallback) has posted ≥ 10 reports in
  the last 7 days. The per-IP threshold is more lenient than per-email
  because shared IPs are legitimate (home WiFi, office NAT, CGNAT in
  India). Both thresholds tunable in `src/lib/spam.ts`. No UI signal —
  the contributor sees the standard success / verify flow. Aggregate
  readers (when the publish-time recompute lands) use
  `effectiveSubmissionFilter()` to exclude flagged rows EXCEPT when the
  society has only flagged data (degrade gracefully — don't blank a
  spammer-only society). Verified emails are NOT exempt: verification
  proves inbox ownership, not non-spamminess. Anonymous and IP-less
  submissions skip their respective rule.
- "Verify email" button on Step 1 of /submit (user feedback 2026-05-30,
  RENT-ahstlnjb continued). Clicking it sends the verification email
  immediately — no need to finish the form first. Cookie-backed
  (`rl_preverify`, HttpOnly Secure SameSite=Lax, 30min); the inline status
  block then renders the inbox prompt + 6-digit code input; both magic-link
  and code paths consume the same pre-verification row. At final submit
  time the cookie's pre row is attached to the new submission: if already
  consumed → submission immediately `verify_state='verified'`; if not yet
  consumed → linked anyway, so the SAME email's link verifies retroactively
  (no duplicate mail). A soft nudge fires when the user clicks
  Continue/Skip with an email typed but never clicked Verify email — they
  can still proceed. Picking a society from the dropdown now also
  auto-fills the area field (separate small fix shipped earlier as
  bcead4b).

### Changed

- Step 1 of /submit now has an optional **Your email** field framed as a
  credibility signal ("Verified reports are weighted more heavily and
  surfaced as 'verified resident' on the society page"). The email carries
  through Step 2 and pre-fills Step 3's contact field with a
  "Carried from Step 1 — edit or clear" hint. Verification fires at the
  final persist boundary (Step 1 skip OR Step 3 submit), not at Step 1
  continue (the submission row doesn't exist yet). When the contributor
  also opts in to "willing to help" on Step 3, intros are gated downstream
  on `verify_state='verified'` — the opt-in is dormant until verified.
  Single source of truth: new `isActiveOptIn()` helper in `data/submission`.
- Split the optional Step 2 of /submit into two shorter steps to reduce
  perceived form length and drop-off (RENT-tpsfwybf). Progress now reads
  "Step 0X of 3". Step 2 carries unit detail + society experience (sections A
  + B); Step 3 carries source channel + movers + the help-future-renters
  opt-in (sections C + D + E). Both still fully optional; existing Step 1
  "skip rest" shortcut unchanged. Step 3 has a Back button that preserves all
  filled state. Turnstile only gates the final persist (Step 3) — Step 2 is a
  pure navigation hop. Old `/submit/step2` POST endpoint replaced by
  `/submit/step2a` (validates section-A numeric ranges + renders Step 3) and
  `/submit/step2b` (final persist + verify trigger).

### Added

- Email verification for submissions (RENT-ahstlnjb). When a contributor opts
  in to "willing to help" + provides an email on Step 2, we send a single
  email containing **both** a magic link (`/verify/<token>`) and a 6-digit
  code; the contributor picks whichever they prefer. Both expire in 30 min;
  5 wrong codes locks the attempt and forces a resend (60s cooldown). Verified
  reports are flagged on the submission row (`verify_state` + `verified_at`)
  — orthogonal to moderation, so admins still review every report. Built
  behind a single `src/lib/email.ts` `sendEmail()` interface (Resend-backed
  today, gated to log-only no-op when `RESEND_API_KEY` is unset so local dev
  + pre-secret staging still work). New table `email_verifications` carries
  the token, code, expiry, and attempt counter.
- Staging environment (`wrangler deploy --env staging`) on a separate
  `workers.dev` subdomain (see `wrangler.toml`) — its own D1 (`rentlens-staging`),
  its own secrets (staging admin creds + Turnstile **test** keys), `noindex`.
  Promote to prod only after verifying here.
- `scripts/set-secrets.sh [env]` — per-environment secret push
  (`.secrets.local` for prod, `.secrets.<env>.local` for named envs).

### Fixed

- Staging deploy no longer steals the `rentlens.fyi` custom domain
  (`routes = []` override on `[env.staging]` stops the top-level route being
  inherited).

## [0.1.0] — 2026-05-30

Initial release — RentLens live on Cloudflare at **https://rentlens.fyi**. A
ground-up Cloudflare-native rewrite of the Go/Templ/Postgres original (Workers +
Hono + hono/jsx + D1 + Tailwind), free-tier hosted.

### Added

- **Catalog & read pages**: homepage (featured strip + autocomplete search +
  area/BHK filter pills, HTMX), society detail pages with rent breakdown /
  qualitative / moving-in / compare-nearby, sparse "reporting in progress"
  state, and 404s. 36-society Bengaluru seed + 68 aliases.
- **Submit flow**: 2-step contributor form with server-side validation,
  "+ add new society/area" affordances, pending-society/area moderation upserts,
  and a success page with pending-aware copy.
- **Contact** form with ntfy push notification (fire-and-forget).
- **Static pages**: how-it-works (methodology + FAQ + data-label explainer),
  privacy, terms.
- **Admin moderation** behind basic-auth + an obscure prefix: dashboard, pending
  societies/areas queues with real transactional actions (merge / create /
  promote / reject), messages queue (resolve / reopen / mailto reply), audit log.
- **Turnstile** anti-spam on the submit + contact forms (gated; no-op without keys).
- **Builders table** with a Category-A tier flag that drives the homepage
  featured strip (non-A builders stay searchable), plus an admin builder select
  + management page.
- **Provenance tier** (`seed` / `estimated` / `resident`) with an honest,
  explained label on society pages — so seeded data is never mistaken for
  resident-reported data, and real data is preferred as it arrives.
- **Infra**: D1 migrations, `rentlens.fyi` custom domain + edge cert, www→apex
  redirect, secrets tooling (`scripts/set-secrets.sh`).

[Unreleased]: https://github.com/aar-gee/rentlens-cf/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/aar-gee/rentlens-cf/releases/tag/v0.1.0
