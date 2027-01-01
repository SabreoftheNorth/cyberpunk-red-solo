# Phase 3.5 C1 · Shared design system and application shell

Implemented 31 December 2026. The owner subsequently confirmed visual and functional acceptance with “Weak Kingsley”.
The [B recovery follow-up](PHASE_3_5_B.md) passed verification before C1.
IndexedDB stays at v10. Rules, dependencies and persisted contracts are unchanged.

## Review the production build

Open `.local-data/phase-3.5-c1/Review.html` locally. Keep it beside the
unchanged `.local-data/phase-3.5-a/` reference. Both are Git-ignored.
Choose a viewport and screen, compare with the reference and open either
image at native resolution. The gallery contains seven production views
at 1366×768 and 1920×1080, two mobile captures and two recovery states.
The comparison uses the closest reference screen for shell variants.

An isolated Brave profile loaded the Vite production build with synthetic
campaign and pack fixtures. Width checks covered 320, 390, 971, 1024,
1040, 1201, 1280, 1350, 1366 and 1920 CSS pixels. The shell fit without
horizontal overflow after breakpoint adjustments. Settings and context
fit at both desktop targets. Full assistive technology review remains open.

## Shared implementation

- Use presentation/styles/tokens.css, components.css and shell.css with
  the existing form, panel, button, dialog and status components and
  DisclosureMenu. Oswald headings, dark surfaces, red selection marks,
  focus outlines and local city artwork carry the approved direction.
- The five primary links are Overview, Dice & Checks, Oracle, Random
  Tables and History. Campaigns and Settings stay separate. The context
  strip reads the selected campaign's mission, scene and session through
  application queries. History shares scoped interpretation drafts with
  the existing gameplay tools.
- Display density, compact desktop navigation, high contrast and hidden
  artwork apply for this session. Reset preferences restores defaults.

## Intentional differences and remaining work

- An additional menu keeps Missions and planned destinations discoverable
  without crowding the primary row. Compact mode retains the old collapse
  option. Narrow layouts use a dialog to keep the controls reachable.
- The footer reports local database status, version and navigation keys.
  Settings previews artwork and reports application information. Pack
  management stays in Tables until D to preserve the current import flow.
- Overview and Dice still scroll at both desktop targets. Their interiors
  retain the existing workflows during C1. The [roadmap](RECOVERY.md)
  assigns first run, campaigns and scene art to C2, rosters and Missions
  to C3, Tables to D, Oracle and full History to E and Dice to F.

## Owner review

1. Compare the shell, context and Settings at both desktop sizes. Try
   compact navigation, density, contrast, hiding artwork and reset.
2. Use Tab, the skip link, Alt+1 through Alt+5 and Escape. Check focus
   after closing menus and the mobile dialog. Verify active indicators
   and the distinction between available and planned destinations.
3. Check standalone navigation, select a campaign, change mission or
   scene and return to a tool. Verify scoped history and note drafts.
4. Review the recovery screenshots. Use only disposable fixtures for
   malformed records. Verify explicit consent, the persistent warning,
   suspended imports and presets, and readable saved results.

The owner subsequently authorized [C2](PHASE_3_5_C2.md). No commit was authorized.
