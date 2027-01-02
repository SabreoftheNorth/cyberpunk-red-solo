# Phase 4.5 A — Mission Builder and draft review

2 January 2027 · Implemented and verified · Owner visually and functionally accepted with “Weak Kingsley”. All manual checks passed.

The owner accepted [4.4 B](PHASE_4_4_B.md), including IndexedDB v12.
The lazy-loaded Builder uses the existing campaign, preparation, chart
ownership, history and generation services. The schema is unchanged.

## Entry and workflow

Open **Mission Builder** on first run or in Missions. The draft library
switches between standalone and campaign preparation without changing
the selected campaign. Choose a blank draft or an existing mission as
the starting point. Drafts can be incomplete. The brief, objectives,
payment and notes tabs share one save action. Saved drafts have scoped
links. **Reload** asks before discarding local edits. Archived workspaces
and accepted drafts are read-only.

The inspiration pane uses the [approved role bindings](PHASE_4_1.md#content-compatibility)
and displays availability. Manual readings are cleared after resolution.
Choose an entry directly to avoid rolling. A flat category can lead to
a second explicit lookup. For linked and custom sources, choose the
table explicitly. The embedded Oracle offers Closed Questions and
single-table Open Questions with rerolls. Full multi-prompt configuration
remains in Oracle. No table is required for authored play.

Keep and Pass update history. Modify preserves original evidence. Use in
draft asks before replacing populated text or saving current edits.
The brief save precedes a separate transaction for the suggestion, its
wording and use. A failed application leaves the saved edits intact.
Retry history save reuses the prepared record. A stale revision requires
review and explicit reload. Unsaved input and pending history saves are
session-only across navigation. Save before closing the browser.

Copy a standalone draft into a writable campaign and open the copy.
Review requires a saved title and category. Review existing values and
select only objectives to create. Confirm acceptance separately. The
same review keeps the operation ID for retries. Existing mission status,
narrative selection and sessions remain independent. No automatic payout.
See the [rules register](../../RULES_REFERENCE.md#84-mission-builder).

## Manual acceptance

1. Start without installed packs. Save an incomplete standalone brief,
   reopen it, complete it and copy it into a campaign.
2. Generate a detail, compare manual and direct entry results, modify a
   suggestion and check replacement confirmation and original evidence.
3. Review a new mission with one proposed objective selected. Check the
   Missions roster, then prepare changes to that existing mission.
4. Check keyboard access, artwork off, compact density, narrow layout
   and archived read-only access.

Production Brave captures are private under
`.local-data/phase-4.5-a/` (builder, result and review at 1366×768
and 1920×1080, plus narrow390.png). The browser fixture used the
local private pack in a temporary profile. Public tests use synthetic
content. Cross-browser and assistive technology review remain limited.
The main bundle size warning persists. See [4.5 B](PHASE_4_5_B.md) for the subsequent Beat Chart workspace.

## Integration update · 4.6

Under Notes, expand Mission references to enter named NPCs, factions and
locations with optional notes. Confirm removal of populated references.
Review shows proposed changes, removals and any draft chart transfer.
Only final acceptance writes the mission supplement. See [4.6](PHASE_4_6.md).
