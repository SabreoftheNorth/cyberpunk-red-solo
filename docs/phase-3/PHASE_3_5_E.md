# Phase 3.5 E · Oracle, interpretations and history

1 January 2027. D received visual and functional acceptance. The owner subsequently
accepted E visually and functionally with “Weak Kingsley”. Artwork for player campaigns and gameplay screens is
[approved for F](RECOVERY.md). No custom uploads or persisted changes.

## Play

- Closed Questions uses a question, player-selected probability and a
  single automatic or manual d100. Open Questions starts with the question.
  Choose one source for the trio when several packs are installed.
  The private Single Player Mode preset uses three independent 1d100
  readings. Street Signals is original 1d6 content.
- Choose tables to combine individual sources or repeat a table.
  Adding configured prompts rolls the entire configured list again
  against the latest result. Rerolling one card appends an attempt.
  Expand roll details to inspect the source, dice and previous attempts.
  Each revision creates a separate history record. New results clear
  the previous reroll reading. Retries use the pending original record.
- Keep and Pass are reversible session markers on individual records.
  They have no effect on campaigns, generated text or dice. A saved
  interpretation remains with its original roll across reload. Editing
  or clearing a note preserves the immutable result. Unsaved drafts
  survive route changes within the session. Existing stale-edit handling
  requires a player decision if saved text has changed.
- Recent rolls shows up to five matching records. History searches the
  active scope by type, question, result, table source, past prompt
  attempts and saved note. Original snapshots remain readable without
  installed source packs. Filtering is local and the scoped list still
  loads in full.

## Reference and review

Single Player Mode printed pp. 12–13 and 32 cover Closed Questions.
Page 13 and pp. 34–36 cover the Open Question trio. The local PDF
positions are one higher. No domain rules or IndexedDB v10 changes.
Prompt ordering, history controls and session markers are application
conventions. Persistent acceptance state and direct table selection
remain in the 3.6 review register.

Review the captures under `.local-data/phase-3.5-e/screens/`. They use
original content. Try both question types, mixed prompts, a reroll, a
note and a history search. Check standalone versus campaign scope.
The isolated browser check uses the real local pack for a separate
manual trio and reroll, and verifies saved-note search after reload.
Narrow checks cover horizontal overflow at 390 px. Cross-browser and
assistive technology review remain open. Acceptance authorized F.
