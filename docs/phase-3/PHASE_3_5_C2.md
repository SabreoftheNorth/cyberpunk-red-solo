# Phase 3.5 C2 · First run, campaigns and scene-led Overview

31 December 2026. The owner accepted the C1 production shell visually
and functionally with “Weak Kingsley”. The owner subsequently accepted C2 with “Weak Kingsley”.

## Review

Open `.local-data/phase-3.5-c2/Review.html` with the approved
`.local-data/phase-3.5-a/` archive beside it. Choose a size and state
and click either image for native resolution. Both directories are
Git-ignored. The production captures use isolated synthetic data.

1. Start with no selection. Try the illustrated sample, then enter Dice,
   Oracle or Tables directly. Check that rolls go to standalone history.
   Return with campaigns in the library and check the library shortcut.
2. Create and open a campaign with just a name. Confirm draft status,
   no session and accessible gameplay. Use the optional fields when
   editing. Check keyboard focus on entry, Tab, Escape and return focus.
3. Preview another campaign, then explicitly select it. Check filters,
   sorting, clear selection, status confirmation, archive, archived
   rosters and restore. Use disposable campaigns for lifecycle tests.
4. Choose a mission and scene, return from a tool and reload. Check
   location, description, mission briefing, relevant objectives, session
   and three latest saved results. Check another campaign and standalone
   history for isolation. Try an independent scene with no mission.
5. Check compact density, contrast, artwork suppression, long text,
   narrow layouts and both desktop targets. Review the existing roster
   dialogs only as entry points. Their redesign belongs to C3.

## Design choices

- The welcome screen uses the approved city illustration and three tool
  symbols. The relay artwork belongs to the original sample. Player
  campaigns retain the prototype's neutral treatment to avoid implying
  a location. Settings controls the artwork.
- The sample is a read-only prompt with standalone tools. It creates no
  campaign, session, example rolls or imported content. Returning players
  without a selection see the library shortcut in its place.
- Create & open explicitly requests two existing commands. A selection
  failure after a successful create points back to the saved campaign.
  Opening, previewing and filtering never activate a draft.
- The story chooser saves explicit selections immediately. Clearing a
  parent lets players choose independent records. A mission briefing
  disclosure preserves status and description. The context strip shows
  the independent session. Roster links open the existing dialogs in
  Campaigns. Count badges requiring additional roster reads are deferred.
- Recent rolls follow the active gameplay scope. Standalone mode has
  a distinct heading and an explicit switch back to campaign history.
  Rows open History. Detailed history navigation belongs to E.
- Real table availability and limited-library warnings remain in force.
  The original starter and private official libraries belong to D.

## Verification boundaries

The production checks use Brave and an isolated IndexedDB profile.
Selections, campaign, mission, objectives, scene and session fixture rows
were compared across navigation and reload. The owner database was never
opened for testing. Automated tests cover first run, keyboard preview,
create and reopen, archived access, confirmed restoration and scoped
results. Full screen reader and cross-browser testing remain open.

No official rules, application services, data contracts, dependencies or
v10 migrations changed. C3 subsequently replaced roster entry dialogs with full-page browsers.
