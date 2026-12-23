# Spec — UI Components and Theme System

- Status: Draft (2026-10-18); implementation notes per section (app shell footer: slice 5.23; tile card art: slice 5.24; phone drawer and tablet rail: slice 5.26; Most played page, ten-slide spotlight, ticker quotes: slice 5.27; game logos on the player overlay: slice 5.30; card art per language: slice 5.32; desktop icon rail: slice 5.38; one menu look on tablets and phones: slice 5.39; menu button in the top bar: slice 5.42; home page polish: slice 5.46; category pages polish: slice 5.47; game page polish: slice 5.48; favorites page polish: slice 5.49; search page polish: slice 5.50; mouse drag on the horizontal rows: slice 5.53; site footer polish: slice 5.57)
- Related: [Roadmap §3–4](../plan/roadmap.md), [ADR 0005](../adr/0005-internationalization.md), [Accounts](accounts.md), [Leaderboards](leaderboards.md), [Voting](voting.md)

## 1. Goals

- A catalog that feels instant: browse, hover, click, play.
- Distinct looks — **minimal**, **cartoon** and **arcade** (the Ayvago Arcade look) — from one component library. A fourth, **retro**, was retired in slice 5.11 ([ADR 0014](../adr/0014-three-themes-minimal-default.md)).
- Accessible (WCAG 2.2 AA), localized (en, tr) and mobile-first.

### Lessons taken from CrazyGames
CrazyGames uses a persistent **left navigation** (home, recently played, new, trending, categories), a top bar with **search** and account, a home page made of **horizontal shelves**, game tiles that **play a short video preview on hover**, a game page with the game in the center, rating and favorite controls under it and **related games** beside it, and a "new games" shelf that gives fresh releases exposure. Ayvago keeps this proven browsing model and differentiates through themes, leaderboards and a cleaner, ad-light player area.

## 2. App shell

| Region | Desktop (≥ 1024 px) | Tablet | Phone |
|---|---|---|---|
| **TopBar** | Logo (the Ayvago Games lockup from the boot intro), rotating slogans (≥ 900 px), search with suggestions, settings (theme and language), coins (later), avatar menu | Same, without slogans | Menu button (☰), logo, search icon (opens `/search`), settings (theme and language), avatar |
| **SideNav** | Collapsible rail: Home, New, Most played (slice 5.27; was Recently played), Favorites, divider, the categories (the Ayvago Arcade genres: Arcade, Action, Casual, Puzzle, Retro, Sports, Strategy, Card, Word; empty ones hidden), Multiplayer (hidden while empty) | Icon rail (640–1023 px) with a toggle that expands it to icons and text, remembered | A drawer from the left behind the top bar's ☰ (below 640 px), with the same menu |
| **Content** | Max width 1440 px, fluid grid | Fluid | Single column, shelves scroll horizontally |
| **Footer** | A band at the end of the content column: lockup, a line with the game count and English · Türkçe left; Play, Categories and Ayvago link columns right; copyright and "Back to top" under a thin rule | The brand block over the three columns | One column: Play and Ayvago side by side over the categories; 44 px targets |

**Footer** (slice 5.23; polished in slice 5.57). A `<footer>` landmark at the end of the content column on every page, game pages included; never fixed, never inside the player (fullscreen shows only the stage). *Implementation status (5.57):* a band across the content column in `--surface` with a `--border` rule on top (the brand-red rule in Arcade, the ink rule in Cartoon), padding the bottom safe area.
- **Brand block:** the Ayvago Games lockup (its own SVG ids, `idSuffix="-footer"`; pixelated in Arcade) linking home, the line "{count} free games to play right in your browser, on any device. No download, no install." with the live game count from the catalog, and "English · Türkçe" as real links to the same page in each language (`hrefLang`, `lang`, `aria-current="true"` on the current one; native names, no flags; the logic is shared with the Settings popover).
- **Link columns** in one labelled `nav` ("Site links"), each an `h2` over a list it names: **Play** (Home, Games, New, Most played, Multiplayer while there are multiplayer games, Favorites), **Categories** (only categories with games, in two columns) and **Ayvago** (About, Contact, Privacy, Terms of use, Cookie preferences → `/privacy#ads`). The current page has `aria-current="page"`.
- **Bottom row:** "© 2026 Ayvago Games. All rights reserved." (a range from the launch year in later years, "© 2026–2027"; the visitor's year after hydration) and "Back to top", which scrolls to the top (smoothly unless reduced motion is on) and moves focus to the main content, the skip link's target.
- **By width:** desktops put the brand block left of the columns; tablets stack the brand block over the columns; phones (< 640 px) use one column with Play and Ayvago side by side over the categories in three columns. Links and the button are 44 px tall on touch screens. Muted `--text-muted` text (≥ 4.5:1 on `--surface` in every theme). No social links, no newsletter. It is the only privacy link: the side menu ends with "Install the app".

**Legal pages** (Privacy `/privacy`, slice 3.1; Terms of use `/terms`, slice 3.5). Server-rendered, indexed, with hreflang alternates; the text is legal copy and changes only in substance with a new "Last updated" date. *Implementation status (slice 5.61, [plan](../plan/phase-5.md#561-privacy-and-terms-pages-polish--code)):* both pages share one layout (`components/legal/legal-page.tsx`): a hero with an icon tile, the title, the date as a chip and the intro; six "At a glance" cards that only restate the text and link to its sections; an "On this page" table of contents, a sticky column with the current section marked (`aria-current="true"`) from 1024 px and a `<details>` list below; the sections as cards with an icon tile beside each `h2`, about 68 characters a line, landing under the top bar when deep-linked (`scroll-margin-top`); and a contact card with a `mailto:` button from `PRIVACY_CONTACT` and the contact page. Privacy adds "Open your Profile page" (`/profile#data`) to `#delete-data` and shows the ad choice in a settings card in `#ads`; Terms links its ads section to `/privacy#ads`. The anchors are stable: `data`, `delete-data` (Meta's data-deletion URL), `storage`, `ads` (footer, settings), `rights`, `contact`; `service`, `accounts`, `fairPlay`, `names`, `ads`, `rights`, `liability`, `changes`, `contact`. Print shows the text only.

**Navigation by width** (slice 5.26, [ADR 0025](../adr/0025-phone-menu-drawer.md)). *Implementation status:* the phone bottom bar (BottomNav) is retired. One `NavMenu` component renders the menu (Home, Games, New, Most played, Favorites, the categories, Multiplayer, Install the app) for all three shapes, so they cannot drift apart:
- **Desktop (≥ 1024 px):** an 84 px icon rail (slice 5.38; 76 px until 5.42). Pointing at it (after 120 ms, fine pointers only) or tabbing into it opens the full 268 px menu over the page without moving it; leaving closes it. The current page has an accent bar at the rail's edge and the "Categories" heading becomes a rule while it rests. The toggle pins the full menu open, pushing the content, with the same remembered `ayvago-rail` choice as the tablet rail; Esc unpins while focus is in the menu.
- **Tablet (640–1023 px):** the desktop's 84 px icon rail (slice 5.39). Each icon has its label as `aria-label` and as a tip on hover and keyboard focus. The menu button in the top bar opens the full menu over the page, without moving it; a tap outside, a chosen page, Esc or a change of screen shape closes it, and it is not remembered.
- **All three** share one item style: 50 px rows with 24 px icons (slice 5.42), the same icon lane, and an accent bar at the menu's edge beside the current page.
- **The menu button** (slice 5.42) sits in the top bar left of the logo on tablets and desktops, like the phone's drawer button; the rail (84 px) centres its icons under it.
- **Phone (< 640 px):**
  - **Button.** A 44 px ☰ at the left of the top bar ("Open menu", `aria-expanded`, `aria-controls`).
  - **Drawer.** It opens a modal `<dialog>` drawer from the left (300 px, at most 85vw) over a dimmed backdrop, with the lockup and a ✕ close button at the top. Only semantic tokens; Arcade adds its outline, red rule and scanlines.
  - **Closing.** It closes on the backdrop, ✕, Esc, any link, a left swipe, a route change and the screen growing past phone width.
  - **Accessibility.** Focus moves to ✕ on open, Tab wraps inside, and focus returns to ☰ on close. The page scroll is locked while it is open, and `prefers-reduced-motion` replaces the slide with an instant fade.
  - **Game pages.** The rest of the page, a running game's iframe included, is inert while it is open; nothing listens while it is closed.
  - **Top bar.** The phone lockup is 26 px tall and shrinks (down to 64 px wide) when the actions need the room.
  - **Bottom of the page.** Pages reserve only the bottom safe area. The install banner and the toasts sit 16 px above the bottom edge plus the safe area; the cookie and KVKK notice (slice 3.6) 12 px (8 px on phones), and the install banner waits while it shows.

The theme, language and account popovers close each other, and close on an outside click or tap and on Escape.

**Cookie and KVKK notice** (slice 3.6, [ADR 0035](../adr/0035-consent-banner-and-records.md)). *Implementation status:* `components/consent/consent-banner.tsx` in the app shell, right after the skip link. On the first visit it slides up from the bottom (no slide with `prefers-reduced-motion`): a heading, the information notice (aydınlatma) and, as a separate block, the personalised-ads consent question, then three buttons of the same look (Reject optional, Accept all, Settings). Settings lists Strictly necessary (a locked switch), Personalised advertising (a switch, off by default) and Analytics ("Not used"), then Save my choices. It is a `role="region"` labelled by its heading, never a modal: no backdrop, no focus trap, the page and a game stay usable. Escape closes the settings or a reopened banner and never accepts. Focus goes to the ads switch when the settings open and to the heading when the banner is reopened, then back to the opener. It is at most 720 px wide (600 px compact) and never taller than the screen under the top bar; its text scrolls, its buttons stay. Game pages get a compact two-line form while the Play cover is up and nothing once a game runs; rooms and tables leave it for the next page. Where Google's TCF message owns ad consent it shows the information notice alone, after that message was answered, with Google's settings and "Got it". The footer's "Cookie preferences" and the privacy page's "Cookie settings" reopen it with the settings open. Semantic tokens only; Cartoon adds its chunky outline and drop, Arcade square corners and the pixel font on the title and buttons. Checked at 360 px and 1440 px in Minimal light and dark, Cartoon and Arcade, in English and Turkish.

*Implementation status (slice 5.56, [plan](../plan/phase-5.md#556-account-menu-and-settings-polish--code)):* the palette button and the globe button are folded into one **Settings** popover (a sliders icon, "Settings: theme and language", the current language's code beside the icon from 640 px): Appearance (the theme cards and the colour mode) and Language (English and Türkçe as real links to the same page with `hrefLang`, `lang` and `aria-current` on the current one; no flags), then "All settings" (`/profile#settings`) for a player with a profile. It shows on phones too, so the language is one tap away there. The account menu is a pill (avatar ring, name to 14 characters with an ellipsis, level ring, a chevron that turns over; avatar and ring only on phones, 44 px); signed out, a soft-accent "Sign in" pill whose invisible copy holds the place while auth loads. Open, it has a header card (avatar, name, Guest or "Signed in with Google", the level and an XP bar), a guest's save card, rows with icons (Profile, Badges, Settings, Admin for admins) and Sign out last under a rule in the danger colour. Both panels are 320 px under their trigger, pinned under the top bar at the screen's right edge on phones (at most the screen less 16 px), and open with a short drop that reduced motion turns off.

All navigation labels are message keys; layout uses logical CSS properties (`margin-inline`, `inset-inline`) so a future RTL locale only needs a review.

## 3. Pages

### 3.1 Home
*Implementation status (slice 5.74, [ADR 0037](../adr/0037-landing-page-play-and-create.md),
[plan](../plan/phase-5.md#574-landing-page-with-play-and-create--code)):* `/` is a landing page:
Play and Create over a turntable of game characters with a streaming wall of game cards, the
player's last game, then the category chips, Popular this week, New on Ayvago, the Create band and
About Ayvago. It has no side menu, and the top bar lies over the hero. The page described below is
now the catalogue at `/play`, without the About text. The Play | Create switch is in the top bar
from 900 px and at the top of the catalogue on smaller screens.

1. **Hero** — rotating editor's picks (max 5), large cover + short preview video, "Play" button.
   *Implemented (slice 5.17, [plan](../plan/phase-5.md#517-spotlight-carousel-trending-today--code)):*
   the Spotlight is a carousel of the three games trending today (`todayScore`, [voting spec
   §4.3](voting.md#43-combined-scores)), filled up with this week's trend, then the editors'
   featured games, then catalog order. One full-width slide per game (cover, title, description,
   category tags, a "#1 Trending today" / "Popular this week" / "Featured" badge, "Play" on wide
   screens) on a native scroll-snap track: swipe, trackpad, prev / next, dots and arrow keys.
   It advances every 5 s and loops, pausing on hover, keyboard focus, for 8 s after a touch,
   while the tab is hidden and when stopped with its stop button; never under reduced motion.
   No preview video yet.
   *Since slice 5.27 ([plan](../plan/phase-5.md#527-most-played-a-bigger-spotlight-and-thinkers-quotes--code)):*
   ten slides: up to 3 trending today, up to 3 popular this week, the featured games, then the
   newest games ("New on Ayvago"), never twice. The slide shows the game's 16:9 card art
   (`srcset` 640/1280, falling back to the cover) in every theme, Arcade included, in the
   player's language when the game ships a card per language (slice 5.32); only the first
   slide's art loads eagerly. The dots became a slim segmented progress bar (the current segment
   fills over the slide's 6 s and its end advances the carousel; pausing freezes it), a "3 / 10"
   position and a strip of card-art thumbnails to jump to a slide where the carousel is at least
   600 px wide (phones keep swipe and the bar). Slide labels read "3 of 10".
   *Since slice 5.46 ([plan](../plan/phase-5.md#546-home-page-polish--code)):* the badge (with an
   icon for its reason) sits in the text panel above a bigger title, "Play" shows on every size
   (full width on narrow phones), the art fills its half of a wide card, and prev / stop / next
   are one framed group beside the progress bar on every screen size.
2. **Continue playing** — personal (hidden when empty). *Its "See all" opens the Yours tab of
   Most played (slice 5.27; the Recently played page was retired).*
3. **New** — games younger than 14 days.
4. **Popular this week** — by `trendScore`.
5. **One shelf per category** — by `qualityScore`.
6. **Top rated** and **Multiplayer** shelves.

*Implementation status (slice 5.46, [plan](../plan/phase-5.md#546-home-page-polish--code)):* the page
opens with quick category chips (one per category with games, then Multiplayer; one row that
scrolls sideways, its edges faded by CSS), then Continue playing, the Spotlight, Popular this week
(the Most played page's week list since slice 5.43, numbered 1, 2, 3 … with medals for the top
three), New on Ayvago, one shelf per category and Multiplayer. Top rated is not built. Every
section has the same header: an icon tile, the title and a "See all" pill. Rows fade at the side
where more tiles follow and have framed arrow buttons on desktop. Continue playing and Popular this
week are left out when empty. Since slice 5.73 a shelf shows at most 16 tiles (`SHELF_LIMIT`);
its "See all" page has the rest, and the home pages carry their own title ("Ayvago – Free Online
Games in Your Browser").

*Implementation status (slice 5.53, [plan](../plan/phase-5.md#553-mouse-drag-on-the-horizontal-rows--code)):* a mouse can grab the shelves, the spotlight (one slide per drag) and the category chip rows and drag them sideways; they glide on to a snap point after release, and a drag never opens the tile it ends on. Touch and trackpads keep their native scrolling.

### 3.2 Category / list pages
Grid of `GameTile`s with sort (Popular, New, Top rated) and tag filters; infinite scroll with a real "Load more" fallback; SEO-friendly paginated URLs.
*Implementation status (slice 3.5):* each category page opens with a hand-written intro of two or three sentences about the games it holds (`categoryIntro.<category>`, en + tr), which is also its meta description.
*Implementation status (slice 5.47, [plan](../plan/phase-5.md#547-category-pages-polish--code)):*
every list page (a category, New, Multiplayer) opens with the home page's category chips as a
switcher (the current one marked `aria-current="page"`), then a hero: the page's icon in a large
tile, the title, the game count as a chip and the intro on a soft accent backdrop, clamped to two
lines on screen with "Read more" (the whole text stays in the HTML). Category pages sort Popular
(their ranking order, the server's) / New / A–Z and New sorts New / A–Z, with a "Multiplayer only"
filter on lists that mix both kinds; this runs in the browser over the rendered tiles and is kept
in `?sort=` and `?mp=1`, so the server HTML never changes. On Popular the top three carry rank
medals once the ranking job has scored the list. "More categories" cards follow the grid.
Favorites (and the Most played tabs) show a friendly empty state with a call to action. Top rated,
tag filters and pagination are not built: the lists render whole.
*Implementation status (slice 5.49, [plan](../plan/phase-5.md#549-favorites-page-polish--code)):*
the favorites page (`noindex`) shares the hero, sort control, chips, tiles and empty state. Its
hero shows the count once the browser's library is read; it sorts Recently added (the library's
order) / A–Z / Most played (plays of all time, once counted) and filters by the categories of the
player's favorites, kept in `?sort=` and `?cat=`. Every card has a filled-heart remove button
(hover and focus with a mouse, always on touch) and the player's best score over its art;
removing shows an "Undo" bar for 6 s that puts the game back in its place. "Continue playing"
follows the list; the empty state shows three steps, "Browse games" and the "Popular this week"
shelf (or "New on Ayvago" before plays are counted). An info card says whether the favorites live
in this browser, a guest account or the player's account, with a sign-in link where it helps.

### 3.2b Most played
*Implemented (slice 5.27, [plan](../plan/phase-5.md#527-most-played-a-bigger-spotlight-and-thinkers-quotes--code)),
replacing the Recently played page (`/recent` redirects to `/most-played?tab=mine`):*
`/most-played` with three accessible tabs kept in the URL (`?tab=week|all|mine`; arrows, Home,
End): **This week** (`plays7d`) and **All time** (`playsTotal`) from the public
`rankings/catalog` document, and **Yours** from the player's own `users/{uid}/stats` merged with
the browser's recently played list (plays, then last played). A ranked grid of game tiles with a
rank chip on each (gold, silver and bronze for the top three) and a compact play count
("1.2K plays" / "1,2 B oynanma"); a friendly empty state per tab. The side-menu item is
"Most played" with the trophy icon.

### 3.3 Game page
```
┌──────────────────────────────────────────────┬───────────────────┐
│                GamePlayer (iframe)            │ LeaderboardPanel  │
│                                               │ (weekly / all)    │
├──────────────────────────────────────────────┤                   │
│ Title · 👍 92% · 👎 · ❤ · Share · Theater · ⛶ │ Related games     │
├──────────────────────────────────────────────┤ (6 tiles)         │
│ Description · Controls · Tags · Developer     │ Ad slot (desktop) │
└──────────────────────────────────────────────┴───────────────────┘
```
- **Theater mode** widens the player and hides the side column; **fullscreen** uses the Fullscreen API on the player container. A landscape game (manifest `orientation: landscape`) also locks the screen to landscape in fullscreen where the browser allows it (Chrome on Android), and unlocks on leaving; portrait games never lock. *Implemented in slice 5.8.* *Implementation status (slice 5.69, [ADR 0029](../adr/0029-adaptive-orientation.md#amendment-landscape-games-fill-a-phone-slice-569)):* on a phone a landscape game fills the screen as soon as it starts (the cover's Play; on the room and table pages when the match's game opens): fullscreen plus the landscape lock, or, where element fullscreen is missing or refused (iPhone Safari, in-app browsers), an in-page mode in which the same stage is fixed over the viewport (`100dvw` × `100dvh`, above the site chrome, inside the safe areas, the page not scrolling). While the phone is upright a rotate hint covers the game and a solo game is paused (`GHA_PAUSE` / `GHA_RESUME`); a 44 px exit button sits top left, with a gutter beside the game so it covers none of the game's controls. A system exit (back, Esc) ends the mode; the toolbar's fullscreen button enters and leaves it. The iframe is never remounted. Adaptive and portrait games, tablets and desktops are unchanged.
- **Adaptive games** (manifest `orientation: 'any'`). *Implementation status (slice 5.34, [ADR 0029](../adr/0029-adaptive-orientation.md)):* phones portrait, desktops and tablets landscape. A phone is a device where `(hover: none) and (pointer: coarse)` matches and the screen's short side is under 600 px, the rule the game itself uses at boot. The player resolves the stage once after hydration (16:9 on the server render and the first paint): the portrait stage on a phone, the 16:9 stage everywhere else. Fullscreen never locks an adaptive game's orientation. Its card and screenshot are landscape art: Arcade tiles fit the screenshot on its blurred copy, and the player cover shows the card, fitted whole on a blurred copy of itself on a phone's portrait stage. *Slice 5.35:* an adaptive game may ship portrait card art (`assets.cardPortrait` 360×640 and `cardPortrait2x` 720×1280 WebP, one ref or `{ en, tr? }`); on a phone the player cover shows it instead, in the player's language, filling the portrait stage (anchored at the bottom, where the logo sits; fitted whole on a blurred copy on a phone held sideways). Desktops and tablets keep the 16:9 card and never load the portrait art. Tiles, the spotlight and the OG image are unchanged.
- **Player overlay art** (before Play and while loading). *Implementation status (slices 5.24, 5.30 and 5.32, [ADR 0024](../adr/0024-game-card-art.md)):* landscape games show their 16:9 card, which carries the game's logo: the card of the player's language when the game ships one (`assets.card` as `{ en, tr? }`), else the English card. Portrait games show art composed from the in-game `screenshot` (a blurred backdrop, the sharp frame in the middle) with the game's own logo bottom-left (along the bottom on phones): `assets.logo` in `ayvago.json`, a transparent PNG per locale (`{ en, tr? }`, at most 640×320), the player's locale with English as the fallback, fitted into a fixed box that stays clear of the Play button and the loading state. A game without a logo gets its title written there in a display font (Fredoka, or the pixel font for retro games). Every theme shows the art.
- **Written guide** (below the player, under "About this game"). *Implementation status (slice 3.5, [ADR 0027](../adr/0027-game-guides-as-page-content.md)):* when the studio has written a guide for the game (`apps/web/content/arcade-guides.json`, synced with the catalog), the page renders it as server HTML: the manifest description as the lead and the guide's paragraphs, How to play (ordered list), Controls (one row per input; inputs the guide does not describe stay as chips), Tips, Features and the FAQ (h3 + p), plus `FAQPage` JSON-LD. Without a guide the page keeps the description, the input chips and the tags. Coming-soon game pages are `noindex` and the leaderboard pages are `noindex` (both outside the sitemap). *Slice 5.37:* sitemap entries carry `lastmod`: a game page the day the game joined the catalog, a list page the day its newest live game joined; the info pages carry none.
- **Details, guide and side column.** *Implementation status (slice 5.48, [plan](../plan/phase-5.md#548-game-page-polish--code)):* under the toolbar a header shows the game's categories and Multiplayer as the home page's chips and a row of facts (players, the share of likes from 20 votes, the plays of all time; each only when known, no new reads). The online card, the leaderboard and every part of the written guide are cards with the home page's section header (icon tile and `h2`); How to play has numbered discs, the keyboard row of Controls draws its keys as `<kbd>` key caps, the other inputs show their icons, Tips and Features are icon lists side by side on a wide column, and each FAQ question is a `<details>` disclosure whose answer stays in the HTML (the `FAQPage` JSON-LD is unchanged). Tags that name a category link to it (`multiplayer` to `/multiplayer`). "You may also like" has the shelf header with a "See all" pill to the primary category: two columns of tiles under the leaderboard on wide screens, a scrolling shelf on one column. Below 1100 px the order is player, header, online card, leaderboard, guide, related games. The heading stays visually hidden when the card art carries the logo (slice 5.24).
- On phones the page shows a cover with a big Play button; playing opens an immersive view with a floating exit/pause control (respecting safe-area insets) and locks orientation when the manifest requires it.
- Ads never overlay the iframe during gameplay. *Implemented in slice 3.1 ([ADR 0023](../adr/0023-ads-behind-an-admin-switch.md)), switched **off** until the owner turns it on in the admin panel:* the "Ad slot (desktop)" is a labelled ("Advertisement / Reklam") 300×250 banner in the side column between the leaderboard and the related games, rendered only at 1100 px and wider (where the column exists), never on phones, never in theater mode (the column is hidden) and never for `remove_ads` owners. Interstitials come only between games (a game's `requestInterstitial`, leaving a game page after a finished run) and rewarded ads only when the player asks in a game; neither ever covers a run in progress or an online match. With the switch off nothing renders and no ad code loads.

### 3.4 Profile, Leaderboard, Settings, Search
Profile and settings per the [accounts spec](accounts.md); full leaderboard page per the [leaderboards spec](leaderboards.md); search page with instant results (title, tags; localized titles in both locales).
*Implementation (slice 5.45):* the profile page is laid out as the player's home: a hero (character portrait with the level ring, name, XP bar, four headline numbers), then the sections Progress and badges, Personal bests, Settings, Account and Data behind an in-page navigation that is a sticky column from 940 px of page width and five tabs on phones. Settings are label-and-control rows (stacked on phones) with switches and segmented controls; deletion is a separate danger zone. Semantic tokens only; Arcade keeps square corners and hard black edges. Details in the [accounts spec](accounts.md#15-implementation-status).
*Implementation (slice 2.10):* `/search?q=` filters the catalog as the player types. Matching ignores case and accents and folds the Turkish ı, so "yilan" finds "Yılan". A game matches on its titles in every locale, its slug and its category names. The top bar suggests up to six games and Enter opens the page. The page is `noindex`.
*Implementation status (slice 5.50, [plan](../plan/phase-5.md#550-search-page-polish--code)):* the page has the list pages' hero with the query as its title ("Results for “snake”"), a result-count chip and a large field (clear and submit; a plain GET form without JavaScript). Matching is ranked: an exact or leading title first, then title words, words inside titles, tags, category names and descriptions; every query word must match, accents and Turkish letters fold, and titles of both languages match on either page. The query is marked in the result titles (CSS Custom Highlight API), categories the query names show as cards above the games, and the results' categories (with counts) filter them, with Best match / Popular / New / A–Z; query, category and order stay in the address (`?q=&cat=&sort=`). An empty query offers popular searches, "Popular this week" and every category; no results gives the empty state with spelling help, "Did you mean", the categories and "Popular this week". The top bar's suggestions are an ARIA combobox with the same ranking. The page stays `noindex` and makes no new Firestore reads.

### 3.5 Admin panel
`/admin` is an internal tool for accounts with the `admin` claim (`noindex`): flagged scores ([leaderboards spec](leaderboards.md)), games, the players and plays report and bans ([accounts spec](accounts.md)), feedback ([voting spec](voting.md)), App Check and ads.
*Implementation status (slice 5.55, [plan](../plan/phase-5.md#555-admin-panel-polish--code)):* the list pages' hero with an overview row built only from data the panel already has (flags to review, live games, and once loaded the week's plays, the App Check mode and the ads switch), then a sticky tab strip (an ARIA tablist with icons, a count badge on the flags, the arrow keys, Home and End, the tab kept in `?tab=`). Flagged scores are review cards with the game's art, reason chips and Approve / Reject / Ban, a ban asked in a confirmation dialog and the result in a toast; the games table has a filter, thumbnails, vote icons, right-aligned tabular numbers, zebra rows and a header that stays in view; players are rows with Guest / Banned chips; App Check and ads are setting cards (the profile's setting rows and switches) with status pills; loads show skeletons and failures an error card with Retry. Not an admin: an empty state with "Refresh access" or "Sign in". Semantic tokens only; tables scroll inside their card on phones.

### 3.6 About page
`/about` says what Ayvago is: the live game count, the in-house studio and its shared runtime, CC0
art, guest play and accounts, server-checked leaderboards, XP, badges and characters, online rooms
and tables, the looks and languages, and ads in one honest sentence. Server-rendered, indexed, with
hreflang alternates.
*Implementation status (slice 3.5):* a plain article with those sections and a link to the contact
page.
*Implementation status (slice 5.58, [plan](../plan/phase-5.md#558-about-page-polish--code)):* a
hero with the intro and live count, four fact chips, Play now (`/play`) and Contact us, and a fanned
collage of up to four games' card art (featured, then newest; decorative, eager, never preloaded by
a prefetch); a stats strip built only from the catalog (live games, categories with games, live
multiplayer games, the five characters); the sections as four feature cards with icons and checked
highlights; the category chips; a "Turkish favourites" shelf of the live table classics (Okey,
Backgammon, Mangala, Turkish Draughts; a missing one is skipped); and a contact card. No player
counts, testimonials or flags. Semantic tokens only; Arcade square and inked, Cartoon outlined.

### 3.7 Contact

*Implementation status (slice 3.5; polished in slice 5.60, [plan](../plan/phase-5.md#560-contact-page-polish--code)):* `/contact` is email only (no form). The list pages' hero holds an email card: the privacy contact (`PRIVACY_CONTACT`) as a `mailto:` link and a "Copy address" button (Clipboard API, then `execCommand`, else the address is selected for the player; a polite live region says which), with "We usually reply within a few days" and "Write in English or Turkish" chips. Five topic cards (bug, idea, account, privacy, business) open the mail app with a localized, percent-encoded subject; the bug email starts with a Game / Device / Browser / What happened template. A bug report checklist and do-it-yourself cards follow (`/profile#data`, `/privacy#ads`, `/profile#settings`, `/about`). Server-rendered; only the copy button is a client component.

## 4. Components (`packages/ui`)

| Group | Components |
|---|---|
| **Primitives** | `Button`, `IconButton`, `Chip`, `Badge`, `Avatar` (+ frame), `Tooltip`, `Tabs`, `Dialog`, `Sheet` (mobile bottom sheet), `Menu`, `Switch`, `Toast`, `Skeleton`, `ProgressBar`, `Countdown`, `FormattedNumber`, `FormattedScore` |
| **Catalog** | `GameTile`, `Shelf` (horizontal scroll with snap, arrow buttons on desktop), `GameGrid`, `HeroCarousel`, `CategoryNav`, `SearchBox` |
| **Player** | `GamePlayer` (iframe host + SDK bridge), `PlayerToolbar`, `VoteButtons`, `FavoriteButton`, `ShareButton` |
| **Engagement** | `LeaderboardPanel`, `LeaderboardTable`, `EndOfRunPanel`, `VoteReasonSheet`, `SignUpPrompt`, `RewardedAdDialog` (countdown, "watch an ad to continue"), `SeasonCountdown` |
| **Shell** | `TopBar`, `SideNav` (with `RailToggle` on tablets), `MobileMenu` (the phone drawer), `NavMenu` (their shared content), `SettingsMenu` (theme and language, slice 5.56; it replaced `ThemeSwitcher` and `LocaleSwitcher`), `AccountMenu` |

### `GameTile` behavior
- 16:9 cover (AVIF/WebP with blur placeholder), title, up to three category tags (primary first), like percentage, badges (**New**, **Hot**, **Multiplayer**, **Updated**). The arcade theme shows the manifest's in-game `screenshot` instead of the cover, in the games portal's card style. That includes the home spotlight, where the lead game keeps its cover as a portal card. All these cards have the same height: the image is always 9:12, with landscape screenshots fitted on a blurred copy of themselves, the title takes two lines and the tags take two rows. In every theme the cards of one list have the same height (slice 5.6): the card is a flex column that stretches to its row, the cover keeps its aspect ratio, the title takes a fixed area (one line with an ellipsis, two lines on cards 230 px wide or less) and the tag footer is always two rows high, pinned to the bottom of the card.
- *Implementation status (slice 5.24, [ADR 0024](../adr/0024-game-card-art.md)):* the Minimal and Cartoon tiles show the game's **card art** instead of its store cover. The card is a 16:9 image made from in-game frames with a small logo and no text block: `assets.card` (640×360 WebP) and the optional `assets.card2x` (1280×720 WebP, only used with `card`) in `ayvago.json`. Since slice 5.32 each may be a `{ en, tr? }` map (English required) because the logo is part of the art: tiles show the player's language, else English, with the 2x copy of the same language. It fills the tile's media area through `srcset` (640w / 1280w), lazy, with the generated gradient underneath as the loading and failure background. Games without a card show the cover, then the generated placeholder. On hover (pointer devices) and keyboard focus the image zooms slightly under a light scrim and a decorative round play button appears in its centre. Coming-soon tiles get none, and `prefers-reduced-motion` keeps the image still. The "New" and "Coming soon" badges sit over the image with a shadow. Arcade tiles are unchanged, and the spotlight and the game page keep the full cover. The 300 ms preview video below and the blur placeholder are not built yet.
- Desktop hover (after 300 ms) plays the muted `preview.mp4` from the manifest; stops on leave; disabled when `prefers-reduced-motion` or Save-Data is on.
- Fully keyboard accessible (focus shows the same state as hover, without autoplay).

### Implementation choices
- **React Server Components** for pages; client components only where interactive.
- **Radix UI primitives** for Dialog, Tabs, Tooltip, Menu, Switch (accessible behavior, unstyled), added when the first dialog/menu is built. The theme and language popovers use native `<details>`/`<summary>` and need no library.
- *Implementation note:* components live in `apps/web/components` for now and move to `packages/ui` when a second app (sdk-playground) needs them.
- **CSS Modules + CSS custom properties** for styling; no theme-specific code inside components — components read semantic tokens only.
- **Storybook** in `packages/ui` with a toolbar to switch theme, mode and locale; visual checks of every component in all theme/mode combinations.

## 5. Theme system (`packages/themes`)

### 5.1 Token layers
1. **Primitive tokens** — raw palettes and scales per theme (`--arcade-red-500`, `--cartoon-yellow-300`, …). Never used by components.
2. **Semantic tokens** — what components use:
   `--bg`, `--surface`, `--surface-raised`, `--text`, `--text-muted`, `--accent`, `--accent-contrast`, `--success`, `--warning`, `--danger`, `--border`, `--focus-ring`,
   `--radius-sm/md/lg`, `--shadow-sm/md/lg`, `--border-width`,
   `--font-display`, `--font-body`, `--font-mono`, `--motion-fast/base/slow`, `--easing`.
3. **Component tokens** — optional overrides for one component (`--tile-radius`, `--button-shadow`, `--tile-hover-transform`).

### 5.2 Themes and modes

| Theme | Modes | Personality |
|---|---|---|
| **minimal** (default since slice 5.11) | light + dark (follows the system unless chosen) | Neutral surfaces, one accent, 8 px radius, hairline borders, quiet motion |
| **cartoon** | light + dark | Saturated yellow/blue/pink, 20 px radius, 3 px dark outlines, springy hover, confetti on personal bests |
| **arcade** (labelled "Arcade"; the default from slice 2.18 to 5.11) | dark only | The Ayvago Arcade look: brand ink, paper and red, yellow display headings, 0 radius, 3 px black outlines with hard drop shadows, red top-bar rule, scanlines. Tiles are the games portal's cards: the in-game screenshot (9:12, 16:12 for landscape) and cyan / yellow / pink category tags |

Selection is expressed as `<html data-theme="minimal" data-mode="dark">`.

### 5.3 Typography (all with Latin Extended subsets for Turkish)

| Theme | Display | Body |
|---|---|---|
| minimal | Inter (600–800) | Inter |
| cartoon | Fredoka | Baloo 2 |
| arcade | Press Start 2P | Pixelify Sans |

Fonts load through `next/font` with `latin` + `latin-ext` subsets. A glyph test page (`/dev/glyphs`) renders `ç ğ ı İ ö ş ü Ç Ğ Ö Ş Ü` in every font; fonts that fail are replaced.

*Implementation note:* the fonts are self-hosted through `@fontsource` packages (Latin + Latin Extended), not `next/font`. Press Start 2P draws the capitals İ, Ö and Ü squashed like a lowercase i, ö and ü, so every Press Start 2P stack starts with "Ayvago Pixel TR", a three-glyph face (U+0130, U+00D6, U+00DC only) from the studio with full-height İ, Ö and Ü (slices 5.7 and 5.31, `packages/themes` `PIXEL_FONT`). Their marks sit a quarter em above the cap height: pixel-font text in a clipping box needs a line height of at least 1.5. Every bundled font and its license is listed in [docs/assets/LICENSES.md](../assets/LICENSES.md).

### 5.4 Theme effects
Optional layers that never change layout:
- Arcade: scanline overlay (`body::after`).
- Cartoon: spring hover on tiles, confetti on personal bests.
- Arcade: the logo's word and mark are pixelated by an SVG filter (3 px blocks); top-bar slogans step in like a marquee.
- Top-bar ticker (slice 5.27): after every two slogans (4 s each) a short thinker's quote (6 s), in italics with "— Author" in a muted style; long lines end in an ellipsis and keep the attribution, the bar never wraps. Fifteen quotes, each checked against its primary source (list in [the plan](../plan/phase-5.md#527-most-played-a-bigger-spotlight-and-thinkers-quotes--code) and in `apps/web/lib/shell/ticker.ts`).
- All effects are disabled under `prefers-reduced-motion`.

### 5.5 Persistence without flashing
- The choice is stored in a cookie (`ayvago-theme`, `ayvago-mode`) and, for signed-in users, in `users/{uid}.theme/mode`.
- Pages stay statically rendered: a tiny inline script in `<head>` (`themeBootstrapScript` in `packages/themes`) reads the cookies and sets `data-theme`/`data-mode` before first paint, so there is no flash of the wrong theme. When the mode is "system", no `data-mode` is set and the CSS follows `prefers-color-scheme`.
- Without a saved choice (no cookie, no account preference) the page renders `DEFAULT_THEME` in `DEFAULT_MODE`: **minimal** in **dark** colours since slice 5.68 ([ADR 0034](../adr/0034-minimal-dark-default.md)), whatever the OS prefers; a saved "system" mode follows the OS. From slice 5.59 to 5.67 the default was cartoon in light colours, from 5.11 to 5.58 minimal in the system's colours, from 2.18 to 5.11 arcade. Players who chose a theme keep their choice. A saved **retro** (retired in 5.11) reads as arcade: `RETIRED_THEMES` / `normalizeThemeId` in `packages/themes`, applied by the head script, the account store and the PWA manifest route.
- *Implementation note:* reading the cookie on the server was the original plan, but it would make every page dynamic; the inline script keeps static generation and ISR.

### 5.6 Games and themes
- The legacy GHA variables (`--bg`, `--bg-card`, `--accent`, `--text`, `--text-dim`, `--border`, `--radius`, `--success`) are kept as aliases of the semantic tokens.
- `GHA_START.config` includes `{ theme, mode, tokens }` (a flat map of the semantic token values), and `GHA_THEME_CHANGE` sends updates. Games may apply them; the SDK's own overlays always do.

### 5.7 Accessibility checks
- An automated test computes contrast for every text/background token pair in every theme and mode and fails CI below WCAG AA (4.5:1 body, 3:1 large text and UI).
- Visible focus ring in every theme (`--focus-ring`), keyboard navigation for shelves (arrow keys) and the player toolbar.
- Touch targets ≥ 44 × 44 px.

## 5.8 Installable app (PWA)
- **Manifest and icons.** `app/manifest.ts` declares a standalone app with brand ink colors and
  the Ayvago mark: 192/512 icons and a maskable icon. `app/apple-icon.png` and `appleWebApp`
  metadata cover iOS.
- **Service worker.** `public/sw.js` handles page navigations only, network first, with an
  offline page, and is served with `no-store`. Nothing else is cached, and games (cross-origin
  iframes) are untouched.
- **Install banner.** `InstallPrompt` sits at the bottom of the screen, 16 px above the edge plus
  the safe area (above the phone bottom bar until slice 5.26 retired it).
  - Chromium shows our "Install" button, which opens the browser's own prompt.
  - iOS shows a Share → Add to Home Screen hint.
  - It shows on the first visit. An inline script keeps an early `beforeinstallprompt` for it.
  - It is hidden when the app is installed and on game pages.
  - "Not now" snoozes it for 7 days, then 14, then 30 for every later dismissal.
- **System bars.** `theme-color` and the manifest's `theme_color`/`background_color` follow the
  active theme's bar color. An inline head script creates both tags before the first paint
  (Next metadata would reset them on navigation), and the page retargets the manifest link to
  `/manifest.webmanifest?theme=&mode=`. The installed app's status and navigation bars then match
  the top bar.
- **Install link.** "Install the app" sits at the bottom of the side menu, and so at the bottom
  of the phone drawer (until slice 5.26 phones had it at the end of every page instead). It shows
  until the app is installed.
  - It opens the browser's prompt when there is one.
  - Otherwise it opens the banner with the iOS hint, or with manual steps for other browsers.
  - Edge on Android gets a hint: some launchers need its "Home screen shortcuts" permission
    before it can add the app, and Chrome installs in one tap.

## 6. Performance budgets

| Metric | Budget (mobile, 4G) |
|---|---|
| LCP on home and game pages | ≤ 2.5 s |
| CLS | ≤ 0.1 |
| INP | ≤ 200 ms |
| JS shipped on the home page | ≤ 150 KB gzipped (excluding the game iframe) |

Covers are served as responsive AVIF/WebP; preview videos load only on hover intent.

## 7. Acceptance criteria

- Switching theme or mode updates the whole UI and a running game's SDK overlays without reloading.
- A first visit with a saved theme cookie renders the right theme with no flash.
- Every component renders correctly in all 6 theme/mode combinations and both locales in Storybook.
- The contrast test passes for all themes.
- Lighthouse on the home page meets the budgets above on a mid-range phone profile.
