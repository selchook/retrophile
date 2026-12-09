# ADR 0035 — Cookie and KVKK notice with server-side consent records

- Status: Accepted (2026-12-09)
- Related: [ADR 0023](0023-ads-behind-an-admin-switch.md) (ads behind an admin switch, Consent
  Mode v2, Google's TCF CMP), [ADR 0006](0006-score-sessions.md) (App Check on callables),
  [roadmap §9.1](../plan/roadmap.md#91-ads),
  [Phase 3 plan §3.6](../plan/phase-3.md#36-cookie-and-kvkk-notice-with-consent-records--code)

## Context
Slice 3.1 gave the platform an ad consent notice, but it only appeared once the ad script was
live, and ads are off. So nobody saw any consent UI, and the KVKK information notice lived only
on the privacy page. The owner asked for two things:
- a KVKK and cookie notice that comes up from the bottom of the screen;
- a record of every consent the platform collects.

Three legal rules shape the design:
- **KVKK keeps the information notice (aydınlatma, art. 10) apart from explicit consent (açık
  rıza, art. 5/1).** The Personal Data Protection Board's guidance says the two must not be
  merged into one text or one action.
- **Consent must be as easy to refuse and withdraw as to give** (GDPR art. 7(3), the Board's
  cookie guide of 2022): no pre-ticked boxes and no "accept" that stands out over "reject".
- **The controller must be able to prove consent** (GDPR art. 7(1); under KVKK the burden of
  proof is the controller's).

The platform has no analytics, so the only optional purpose today is personalised advertising.
Visitors in the EEA, the UK and Switzerland get Google's certified TCF message once ads are live,
and that message owns their ad consent.

## Decision

### One notice for everyone, at the bottom of the screen
`components/consent/consent-banner.tsx` sits in the app shell, so it is on every page. It slides
up from the bottom on the first visit, whether ads are on or off. Its parts:
- **The information notice.** Who the controller is, what is stored (language, theme, session,
  library copy, this choice), why (to provide the service; no consent needed), that there is no
  analytics, and a link to the full notice (`/privacy#storage`).
- **The consent question.** A separate block with its own heading: personalised ads through
  Google's cookies, only with consent, and how to withdraw it.
- **Three buttons of the same look:** "Reject optional", "Accept all" and "Settings". Settings
  lists the categories:
  - Strictly necessary: locked on;
  - Personalised advertising: a switch, off by default;
  - Analytics: "Not used".

  Settings then offers "Save my choices".
- **Not a modal.** No backdrop and no focus trap: the page and a running game stay usable. The
  banner is a `role="region"` labelled by its heading, placed right after the skip link, so it is
  early in the tab order.
- **Escape is never a choice.** It closes the settings, or closes a banner the visitor reopened
  (which already holds a choice). It never accepts or dismisses a first-visit banner.
- **Focus.** It moves to the heading when the visitor reopens the banner, and back to the opener
  (or the main content) when it closes.
- **Motion.** `prefers-reduced-motion` turns the slide off.
- **Safe areas.** The banner sits 12 px (8 px on phones) above `env(safe-area-inset-bottom)` and
  is never taller than the screen under the top bar; the text scrolls and the buttons stay. The
  install banner waits while it shows, so the two bottom banners never stack.

### Game pages
A banner fixed at the bottom would cover a running game's touch controls, so:
- **The game page (`/games/<slug>`)** shows a compact form (two short lines, the same buttons)
  only while the cover with the Play button is up. When a game starts the banner hides, and it
  comes back on the next page or game view until the visitor answers. The game player reports
  "running" through `useConsentGameRunning`.
- **Online rooms and tables (`/games/<slug>/room|table/…`)** defer the banner to the next page,
  because their game starts as soon as the seats are taken.
- **Phones** (amended 2026-12-09, owner request) get the same compact form on every page: the
  full first-visit text covered about two thirds of a 360 px screen. This is a layered notice:
  the two short lines name what is stored and that personalised ads need consent, link the full
  privacy notice, and keep "Reject optional" and "Accept all" equal; "Settings" opens the full
  information notice, the consent text and the categories. A phone is `isPhone` (`useIsPhone`),
  the platform's rule for adaptive games, so tablets and desktops keep the full form.
- **A visitor who opens Cookie preferences** gets the banner on any page.

Nothing is lost while the banner waits: without a choice, personalised ads stay off (Consent Mode
defaults, `requestNonPersonalizedAds = 1`), and the information is on the privacy page linked in
the footer.

### Google's TCF CMP: one consent prompt at a time
- **Detection.** While the ad tag is live (client ID set, switch on, consent message confirmed,
  no `remove_ads`), the banner asks `__tcfapi` whether the GDPR applies.
- **Covered visitors.** If it applies, the banner waits until Google's message has been answered
  (`tcloaded` or `useractioncomplete`). Then it shows only the information notice, "Google privacy
  settings" (`googlefc.showRevocationMessage`) and "Got it". It records that acknowledgement with
  `ads: 'cmp'`, and Google's message remains the one place for ad consent.
- **Everyone else, and everyone while ads are off.** `tcf` is false or unknown, and the full
  banner asks. The advertising choice goes through `chooseConsent`: Consent Mode updates at once
  when ads are on, and the choice is kept for later while they are off.

### Versions and backwards compatibility
`packages/shared/src/consent.ts` holds the versions:
- **`CONSENT_NOTICE_VERSION`** (`2026-12-09`): the notice in force.
- **`CONSENT_MIN_NOTICE_VERSION`**: choices made under an older notice are asked again. A material
  change bumps both constants, and every visitor sees the banner once more.
- **`CONSENT_TEXT_VERSION`** (en, tr): the wording of each language. A wording-only change bumps
  it alone, so every record names the exact text it was given.

What the browser stores:
- **`ayvago:consent`:** `{ notice, ads, tcf, at }`.
- **`ayvago:ad-consent`:** the slice 3.1 key (`granted` / `denied`). It is still written, because
  Consent Mode reads it on the next load. A visitor who has only this key counts as having chosen
  under `CONSENT_LEGACY_NOTICE_VERSION` (`2026-11-11`, the slice 3.1 notice). That notice asked
  the same question about personalised ads, so the choice stands and the banner does not show.
- **`ayvago:consent-id`:** the random consent id.
- **`ayvago:consent-pending`:** records still to send.

### Server-side consent records: a callable, not a client write
Every saved choice (the banner, its settings or the privacy page) sends one record to
**`recordConsent`** (`onCall`, europe-west1). We chose a callable over a create-only Firestore
rule because:
- **Signed-out visitors.** The banner shows before any guest account exists. A rule open to
  unauthenticated writes cannot rate-limit, and Firestore rules do not follow the platform's App
  Check switch. The callable follows it like the player callables: it refuses unverified calls in
  enforce mode.
- **Rate limit.** At most 10 records per consent id per hour, counted in `consentRate/{consentId}`
  in the same transaction as the record. New ids are free to make, so App Check and the functions'
  `maxInstances` bound abuse; the limit stops loops and repeated clicks.
- **Server-set fields.** The time and the expiry come from the server, and the shared validator
  (`parseConsentRecordInput`) rejects anything but the exact shape. There are no free-text fields:
  ids, versions, locales, sources and choices all match patterns or lists.
- **No client access.** `consentRecords/` and `consentRate/` stay closed to every client, admins
  included. The deny-all rule is spelled out for them, with emulator tests.

Each record is `consentRecords/{autoId}` and holds:
- `consentId` (a v4 UUID from `crypto.randomUUID`, kept in local storage);
- `choices: { necessary: true, ads: 'granted' | 'denied' | 'cmp' }`;
- `noticeVersion` and `textVersion`;
- `locale` and `source` (`banner` | `settings` | `privacy-page`);
- `tcf` (true, false or null when unknown);
- `at` (server time) and `expireAt`.

It holds **no IP address, no user agent and no fingerprint**. The callable logs the choice and the
source, never the id.

**Delivery never blocks.** The local choice applies at once. The record goes into a small queue
(at most 5) and is sent in the background. Records that fail (offline, Firebase not configured,
rate-limited) wait for the next page load; a record the server refuses as invalid is dropped.

### No account id in the record
The record holds no uid, even for signed-in visitors (the callable ignores `request.auth`):
- **The choice belongs to the browser,** not the account. It lives in local storage and governs
  the cookies of that browser, including after sign-out and for visitors who never sign in. The
  proof therefore has to name the browser's pseudonym.
- **Data minimisation** (KVKK art. 4/2-ç, GDPR art. 5(1)(c)). Linking the pseudonym to an account
  would add personal data without adding proof.
- **Account deletion stays simple.** Deleting an account does not have to decide whether proof of
  consent survives it.

**Finding records.** The privacy page shows the visitor their consent id with a copy button, to
quote in a KVKK or GDPR request. The owner finds the records with a Firestore console query
`consentId == <id>` (the field's single-field index serves it) and deletes them there.

### Retention: 3 years (owner decision)
`expireAt` is the record time plus 3 years (UTC). Firestore TTL policies on
`consentRecords.expireAt` and `consentRate.expireAt` (1 day) delete expired documents. Both
policies are declared in `firestore.indexes.json` (`fieldOverrides` with `ttl: true`), so the
rules workflow deploys them with the indexes.

Three years covers the period in which a choice can still be in use, since nothing forces a new
choice until the notice changes, plus a margin for complaints and audits. The privacy page says
"3 years" in both languages.

### Admin panel
The Ads tab shows **Consent records, last 30 days**: counts per ad choice from `getConsentStats`
(admin claim; `count()` aggregations over a composite index on `choices.ads` + `at`). No record
is read or returned.

## Consequences
- Every visitor now sees one notice, once, with ads on or off. Turning ads on later changes
  nothing for visitors who already chose.
- The privacy page and the footer's "Cookie preferences" reopen the settings, so withdrawing
  consent takes the same two clicks as giving it.
- The ad-only notice of slice 3.1 (`components/ads/ad-consent-notice.tsx`) and its messages are
  gone.
- One callable and two collections are added, together with an index and two TTL policies. The
  only cost is one function call per saved choice.
- Open for a lawyer's review:
  - the banner and privacy wording;
  - the legal basis named for keeping the records (GDPR art. 6(1)(c) with 7(1); KVKK art. 5/2-e);
  - the 3-year retention;
  - whether choices should expire and be asked again after a fixed period (for example 12
    months), as some EU regulators recommend.
