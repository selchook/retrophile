# ADR 0031 — Cartoon in light colours is the default theme

- Status: Accepted (2026-12-04); superseded by [ADR 0034](0034-minimal-dark-default.md) (2026-12-07)
- Supersedes: the default-theme part of [ADR 0014](0014-three-themes-minimal-default.md)
- Related: [UI and themes spec](../specs/ui-and-themes.md), [Phase 5 plan](../plan/phase-5.md) (slice 5.59)

## Context
Since slice 5.11 a visitor without a saved choice saw the Minimal theme in the system's light or
dark colours. The owner asked for the Cartoon theme in its light colours to be the default.

## Decision
- `DEFAULT_THEME` is `cartoon` and the new `DEFAULT_MODE` is `light` (`packages/themes`).
- The default mode is fixed, not "system": the server renders
  `<html data-theme="cartoon" data-mode="light">`, so a dark OS still gets the light colours on
  the first visit.
- Saved choices win, as before. Picking a theme writes both cookies (`ayvago-theme`,
  `ayvago-mode`); a saved `system` mode makes the head script remove `data-mode`, so it follows
  the OS. A signed-in player's profile preference is applied by `reconcilePreferences`.
- The three themes, the retired-theme mapping and the Firestore rules of ADR 0014 are unchanged.

## Consequences
- Visitors who never picked a theme in a browser see Cartoon light from the next page load.
  Anyone who picked a theme, in the browser or on their account, keeps it.
- Signed-in players whose profile was filled automatically with Minimal / System (a profile
  without a theme stores the browser's theme on first sign-in) keep Minimal; they can switch in
  Settings.
- Games keep receiving the active theme and mode in `GHA_START`.
