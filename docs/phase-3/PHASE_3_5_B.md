# Phase 3.5 B · Correctness and data safety

The owner accepted the original corrections and approved the recovery follow-up. Recovery is implemented and verified. See [recovery roadmap](RECOVERY.md).

## Behavior

- Enter physical dice explicitly. An initial d10 of 1 or 10 requires exactly one additional d10. Leading zeroes use the same numeric interpretation for visibility and submission. Changing the initial reading clears the extra. A resolved check consumes readings even if its save subsequently fails. Validation failure leaves the draft available for correction. Standard, attacker and defender drafts are separate.
- These are input safeguards for the existing rules. Core Rulebook, second printing, Getting It Done, printed pp. 129–130, PDF positions 130–131. Preserve addition on 10, subtraction on 1, no chaining, strict DV and defender ties. No new mechanic or house rule.
- The application provider owns transient tool state keyed by campaign ID or standalone and tool. Switching routes preserves manual values, questions, configured requests, results, pending saves and note drafts. A new preset requires confirmation before replacing a nonempty queue. The history destination is shared across tools. Selection loading and failure cannot silently route a roll to standalone. History reads reject obsolete responses and expose retry.
- Resolve once, prepare one snapshot with its original ID, campaign and time, and retain it through failed writes. Retry calls save on that record. A transaction treats a matching committed snapshot as success even if a note has since changed. The same ID with a different immutable snapshot is a conflict. Never overwrite an existing roll.
- Use the record interpretation when present, including an explicit empty string. Otherwise fall back to the original Open Question interpretation. Preserve the nested snapshot and every attempt. Compare the saved effective text against the editor's starting text in the write transaction. A repeat of an already-applied edit is safe. Divergent edits require reviewing the stored text and explicitly keeping the draft for another save or discarding it.
- Database version 10 and roll record version 1 remain unchanged. No new storage fields, migrations, automatic narrative changes or real campaign operations. No new dependencies.

## Limits

The session survives in-app navigation. Reload, closing the tab or losing the application process can lose unsent work and unacknowledged writes. Reopen the original campaign and tool to retry a pending save. A durable outbox would need separate approval. Text comparison detects conflicting values, not an intervening change that has already returned to the same text. Live cross-tab synchronization and persistent revision counters are outside B. Corrupt history currently fails the affected list without deleting data.

## Stored content pack recovery · approved follow-up

**Before recovery.** ApplicationRoot opens the database and waits for restoration before mounting the application. PersistentContentPacks validates the stored rows in a candidate library and publishes only a fully successful candidate. One malformed or conflicting row can block startup and imports. Repeated retry cannot repair the row. Invalid JSON with a normal key reports the affected pack ID. Malformed row shapes can produce a generic error. The original rows remain intact.

**Implemented policy.** The player must opt in to limited operation on every affected launch. Historical rolls render from saved snapshots independently of the available library. Automatic presets are suspended to avoid substituting tables.

1. Keep a failed database open or unreadable store as a blocking error with retry. Distinguish this from individual invalid optional packs.
2. Read each row and its actual IndexedDB key without writing. Validate data type, JSON, schema, internal ID versus key, versions, ranges and collisions in isolation. Identify every affected key and reason. Never print private entry content in diagnostics. Flag all sides of a collision without choosing a winner by load order.
3. Offer Retry and an explicit **Continue with validated packs** choice listing excluded IDs. Build a temporary registry from only unambiguous valid packs. Keep damaged bytes and all campaigns, links, rolls and interpretations unchanged. No reset, deletion, renaming or automatic replacement.
4. Display a persistent warning. Keep campaigns, dice, Closed Questions and existing snapshots usable. Disable unavailable table operations with a reason. Suspend new imports during degraded operation to prevent collisions with unavailable rows. Permit local raw export for inspection after explicit player action. Revalidate all rows on retry and on next launch.
5. Treat repair, replacement or deletion as separately approved actions with backup, validation, confirmation and transactional rollback. No persisted quarantine flag is required.

Test healthy and damaged rows together, wrong types, mismatched IDs, collisions, rejected reads, retry and reopen, unchanged bytes, no partial registration, and a fully unavailable library. Regression coverage includes recovery consent, collision handling, preservation and history without its originating library.

## Manual acceptance

Use disposable local data. Check both critical faces including 01, change an initial die and try an empty extra. Repeat with both opposed sides. Switch among two campaigns and standalone during a question, return through another route and check the draft. Cancel preset replacement with queued physical readings. Edit the same note in two tabs and verify the second draft remains available after conflict. Reopen history and verify original rolls and prompt attempts. Failure injection and damaged-pack scenarios belong in isolated fixtures.
