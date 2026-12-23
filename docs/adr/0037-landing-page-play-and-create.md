# ADR 0037 — A landing page with Play and Create; the catalogue moves to `/play`

- Status: Accepted (2026-12-23)
- Related: [ADR 0024](0024-game-card-art.md) (card art), [ADR 0025](0025-phone-menu-drawer.md)
  (navigation), [ADR 0035](0035-consent-banner-and-records.md) (the notice),
  [UI spec](../specs/ui-and-themes.md),
  [Phase 5 plan, slice 5.74](../plan/phase-5.md#574-landing-page-with-play-and-create--code)

## Context
The home page was the catalogue itself. The owner wants a first screen that shows what Ayvago is:
two choices, Play and Create, over the games' characters with the games streaming behind them.
Play leads to the platform as it is; Create will be the developer program and is not built.

A page in front of the catalogue has costs. Returning players get one more step, search engines
lose the page with the most links to games, and moving art is heavy and unwelcome to some people.

## Decision
1. **`/` is the landing page, `/play` the catalogue.** The catalogue page moved unchanged, apart
   from its own title and description and the "About Ayvago" text, which stays on `/`. The landing
   page keeps the site's title, the category chips, Popular this week and New on Ayvago, so it still
   links to games in plain HTML. Links that meant "browse the games" point to `/play`; the logo and
   "back home" keep pointing to `/`.
2. **Returning players skip it.** The landing page offers their last game, and the installed app
   starts on `/play` (the manifest's `id` stays `/`, so it remains the same app).
3. **Play | Create stays in view**: a switch in the top bar from 900 px, and at the top of the
   catalogue on smaller screens.
4. **The shell stays one shell.** The landing page marks itself with `data-landing`; CSS (`:has`)
   hides the side menu and lays the top bar over the hero. A second layout would unmount the shell
   on every move between `/` and `/play`, and with it presence, invites and the account state.
5. **Stills first.** The server sends pictures that do not move. The card wall and the front
   character's loop (335 to 600 KB) load after the page has settled, one character at a time,
   never with reduced motion or data saving on. A pause button stops all movement, which also
   stops while the hero is off screen or the tab is hidden.
6. **The scene's colours are art.** Each character has its game's colours, the same in every theme;
   the theme shapes the lettering, the buttons and the outlines.
7. **Interest in Create is a setting on the player's own profile** (`users/{uid}.createNotice`, a
   boolean only its owner can change), not a mailing list. The promise is a notice on Ayvago, so no
   address is collected and no consent to commercial e-mail is needed. It is offered to registered
   players, because guest accounts are deleted after 30 days. It goes with the account's export
   and deletion like the rest of the profile. The admin panel shows the count.

## Consequences
- The search engines' picture of the site changes: `/play` is new and indexed, `/` is lighter.
- When Create opens, that slice must show the promised notice to the players who asked and then
  clear the field.
- A world whose game leaves the catalog drops out of the turntable by itself; a new world needs a
  character drawn with `tools/home-cast` and an entry in `lib/home/worlds.ts`.
