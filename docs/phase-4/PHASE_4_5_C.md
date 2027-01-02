# Phase 4.5 C — Workspace integration

2 January 2027 · Visually and functionally accepted by the owner with “Weak Kingsley”. All manual checks passed, including Welcome, Standalone Play and campaign resumption.

The owner accepted [4.5 B](PHASE_4_5_B.md) and confirmed all manual checks.
This checkpoint changes presentation only. IndexedDB stays at v12.
The [rules register](PHASE_4_1.md) still applies. All navigation and
inspiration actions here are application conventions.

## Context and navigation

The approved illustrated Welcome screen previously appeared at Overview
only without a selection. The brand and **Standalone play** now open
`#/welcome` even with a selected campaign. Overview and **Resume campaign**
return to the saved selection. The three illustrated tools share the page
with Builder, Beat Charts and standalone History. The Beat Charts shortcut
reuses the draft library. A chart needs a draft, which can stay untitled.

Standalone tool URLs use `?standalone=1` with a selected campaign. Navigation
between tools, the scope checkbox, Alt+2–5, recent History and follow-ups
respect the URL. Alt+1 returns to Overview. Campaign selection remains
independent of a Builder workspace switch. The strip identifies the gameplay
scope when preparing another campaign. Saved records survive reload.
Unsent session inputs survive in-app navigation only. Copying a standalone
draft and chart remains explicit and leaves the original in place.

Mission and linked scene details open mission preparation or the live chart.
Overview reads the current Beat from that chart below the scene panels.
Opening links never selects or completes narrative entities. Mission details
also expose the saved preparation supplement. Charts link back to the
mission and associated scenes.

**Use in preparation** on saved Oracle and Random Tables results or History
opens a scoped review. Edit the text, choose a draft field or a pending Beat
and explicitly apply the change. Save outstanding brief edits first.
An offer preserves its evidence and requires separate selection in the
chart. History and interpretations stay independent. Archived campaigns
remain read-only. Mission acceptance still requires Builder review.

## Manual review

1. From first run create a campaign. From Overview open Standalone play.
   Try all six destinations and return with Resume campaign.
2. Leave an unsent question, switch scopes and back, then roll standalone.
   Reload standalone History and confirm the campaign History is separate.
3. Prepare a standalone chart. Copy the brief into a campaign, check both
   charts and review the copy before accepting it.
4. Open preparation from Missions. Set a current Beat, associate a scene
   and follow links in both directions. Confirm Overview retains the scene
   and shows the current Beat without changing any progress.
5. Use a saved Oracle answer in a draft. Offer a table result from History
   to a Beat. Inspect evidence and confirm selection remains manual.
6. Check keyboard access, compact layouts, artwork preference and archive access.

Local production captures are under `.local-data/phase-4.5-c/` outside Git.
Browser checks use a temporary Brave profile. Other browsers and assistive
technologies remain manual checks. See [4.6](PHASE_4_6.md) for formal Phase 4 review.

## Verification

117 targeted tests passed across seven files. The complete verification
pipeline passed 2,584 tests across 113 files, TypeScript, lint, production
build and formatting. The existing main bundle warning remains. The
[development log](../../DEVELOPMENT_LOG.md) records browser coverage.
