# Phase 3.5 F · Dice, checks, artwork and cohesion

1 January 2027. E is visually and functionally accepted. The owner accepted F including artwork with “Weak Kingsley”.

## Play and presentation

GameplayScreen uses DiceControls and check-input for the three modes.
Desktop buttons become a single selector on narrow displays. Standard
checks allow presets and custom DVs. Opposed checks have independent
bonus dialogs and physical readings. Apply commits the configuration
for that side. Cancel or Escape discards unapplied edits. Applied settings
remain until changed. The player tracks their Luck pool. Results show
the margin, critical status and expandable arithmetic. The numbered
badge shows the dice contribution for a standard check, the winning
total for opposed checks and the sum including modifiers for generic dice.

The shared tool heading, results, note editor and recent history follow
the accepted shell. The skill check link in Oracle opens Dice & Checks.
Overview uses the existing city illustration for player campaigns with
and without selected scenes. The sample retains its relay illustration.
Gameplay outcome panels and History use darker overlays. Settings
controls the session preference. No new assets, uploads or schema changes.

## Rules and verification

Rechecked Cyberpunk RED Core Rulebook, Getting It Done, printed pp. 129–130
(PDF positions 130–131). Checks must beat the DV, defenders win ties,
and natural 10 or 1 adds or subtracts one further d10 without chaining.
Luck is committed before the roll. Complementary success and taking
four times as long retain their existing bonuses. No domain rules changed.

Targeted verification passed 140 tests. Full npm run verify passed 2,465
tests in 107 files, TypeScript, ESLint, build and Prettier. Vite retained
the existing chunk-size warning. Isolated production Brave checks covered
standalone and campaign play at both desktop sizes, manual critical dice,
modifiers, ties, a generic automatic roll, Escape focus restoration,
artwork suppression and scene selection after reload. Checked horizontal
overflow at 390 px across Overview, campaign library, all six rosters,
Dice, Tables, Oracle, Settings and History. A compact high-contrast check
at 683 × 384 approximated a reduced viewport. Actual screen reader,
cross-browser, long-text and full zoom coverage remain open.

## Owner review

Review the five production captures in `.local-data/phase-3.5-f/screens/`.
Try a campaign with no scene and a selected scene, toggle artwork,
compare both sides of a manual opposed check and expand Roll details.
Keep and Pass are session-only. Saved interpretations persist separately.
See the [3.6 register](RECOVERY.md) for follow-up. Acceptance authorized 3.6.
