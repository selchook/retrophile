# ADR 0034 — Minimal in dark colours is the default theme

- Status: Accepted (2026-12-07)
- Supersedes: [ADR 0031](0031-cartoon-light-default.md)
- Related: [ADR 0014](0014-three-themes-minimal-default.md), [UI and themes spec](../specs/ui-and-themes.md),
  [Phase 5 plan](../plan/phase-5.md) (slice 5.68)

## Context
Since slice 5.59 a visitor without a saved choice saw the Cartoon theme in its light colours. The
owner asked for Minimal in its dark colours ("minimal-dark") to be the default, in step with a
calmer, softer direction for the platform.

## Decision
- `DEFAULT_THEME` is `minimal` and `DEFAULT_MODE` is `dark` (`packages/themes`).
- The default mode stays fixed, not "system": the server renders
  `<html data-theme="minimal" data-mode="dark">`, so a light OS still gets the dark colours on the
  first visit.
- Saved choices win, as before: the theme and mode cookies, a saved `system` (follows the OS), and
  a signed-in player's profile preference (`reconcilePreferences`). The three themes, the
  retired-theme mapping and the Firestore rules are unchanged.

## Consequences
- Visitors who never picked a theme in a browser see Minimal dark from the next page load.
  Anyone who picked a theme, in the browser or on their account, keeps it.
- Signed-in players whose profile was filled automatically with Cartoon / Light (a profile without
  a theme stores the browser's theme on first sign-in) keep Cartoon light; they can switch in
  Settings.
- `buildThemeCss` puts Minimal on `:root`; its dark block applies through `data-mode="dark"`.
- Games receive the active theme and mode in `GHA_START` as before, so a new visitor's games get
  `minimal` / `dark` tokens.
