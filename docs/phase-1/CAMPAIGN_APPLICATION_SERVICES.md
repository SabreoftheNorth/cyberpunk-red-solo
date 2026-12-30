# Phase 1.4 - Campaign Application Services

Status: Accepted by owner.

## 1. Purpose

Connect campaign domain operations to persistence through
typed application commands and queries.

The application layer coordinates operations without
depending on React, Dexie or browser APIs.

## 2. Commands

| Command | Output |
| --- | --- |
| campaign.create | Campaign |
| campaign.update | Campaign |
| campaign.activate | Campaign |
| campaign.pause | Campaign |
| campaign.complete | Campaign |
| campaign.archive | Campaign |
| campaign.restore | Campaign |
| workspace.select-campaign | Campaign |
| workspace.clear-campaign-selection | null |

Campaign mutations delegate lifecycle and field validation
to existing domain operations.

Creation generates a campaign identifier through the
injected identifier generator.

Mutation timestamps use the injected clock.

## 3. Queries

| Query | Output |
| --- | --- |
| campaign.get | Campaign |
| campaign.list | readonly Campaign[] |
| workspace.get-selected-campaign | Campaign or null |

Queries do not modify campaigns or append campaign events.

## 4. Revision Protection

Every existing campaign mutation requires an expected
revision supplied by the caller.

Invalid revisions return VALIDATION_ERROR.

Stale revisions return CONFLICT.

The repository independently enforces revision consistency.

Empty edits retain the existing domain behavior of
incrementing the revision.

## 5. Campaign Events

Supported event types:

- campaign.created
- campaign.updated
- campaign.activated
- campaign.paused
- campaign.completed
- campaign.archived
- campaign.restored

Successful campaign mutations append exactly one event.

Events preserve campaign and operation identity.

Update events identify changed fields without duplicating
complete campaign descriptions or notes.

Lifecycle events record previous and resulting statuses
and revisions.

Workspace selection does not generate campaign events.

Events are historical records, not the authoritative
source of campaign state.

## 6. Transactional Integrity

Campaign mutations and event persistence execute within
the same transaction.

Archival of the selected campaign also clears workspace
selection within that transaction.

Failed operations roll back related persistence changes.

The existing transaction port and Dexie adapter are reused.

## 7. Campaign Listing

Supported filters:

- Campaign statuses.
- Campaign approaches.
- Case-insensitive text search.

Search covers name, description, setting and starting
location.

Campaign notes are excluded from search.

Filter categories combine using AND semantics.

Multiple values within one category use OR semantics.

An empty filter array matches nothing.

Archived campaigns are included by default.

Supported sorting:

- created-ascending (default)
- created-descending
- updated-descending
- name-ascending

Sorting ties are resolved using ascending campaign IDs.

Filtering and sorting do not mutate the source collection.

## 8. Persistent Workspace Selection

Metadata key:

workspace.selected-campaign-id

The existing metadata table stores the selected campaign
identifier and its modification timestamp.

Database logical version remains 2.

Only existing non-archived campaigns can be selected.

Selection does not modify campaign status or revision.

Creating or restoring a campaign does not automatically
select it.

Clearing selection is idempotent.

Archiving the selected campaign clears its selection.

Missing, archived or malformed stored references produce
explicit errors rather than silent repair.

Explicit selection clearing provides a recovery operation.

## 9. Production Composition

createDependencies exposes campaignServices and
workspaceSelection.

Campaign service handlers:

- commands.create
- commands.update
- commands.lifecycle
- commands.select
- commands.clearSelection
- queries.get
- queries.list
- queries.getSelected

All handlers share production persistence dependencies.

Execution contexts are created using executionContexts.

Presentation must consume application services rather than
directly modifying persistence.

## 10. Verification

| Checkpoint | Passing tests | Test files |
| --- | ---: | ---: |
| A - Application contracts | 860 | 48 |
| B - Creation and editing | 898 | 50 |
| C - Lifecycle services | 918 | 51 |
| D - Campaign queries | 958 | 53 |
| E - Workspace selection | 990 | 55 |
| F - Composition integration | 1000 | 56 |

Coverage includes:

- Domain validation delegation.
- Revision conflict detection.
- Event generation and operation identity.
- Transaction rollback.
- Campaign filtering and sorting.
- Persistent workspace selection.
- Explicit selection recovery.
- Concurrent campaign mutations.
- Concurrent selection and archival.
- Separate database connections.
- Database reopening and composition recreation.

## 11. Known Limitations

- Persistence integration tests use simulated IndexedDB.
- Campaign listing filters records in memory.
- Name sorting is deterministic, not locale-sensitive.
- The selected campaign query uses a read-write transaction
  for consistent retrieval.
- Transaction scope still includes all database tables.
- Typed campaign event payloads do not provide event-specific
  runtime validation for external imports.
- Operation identity does not provide command idempotency.
- Campaign event ordering is not guaranteed to represent
  causal order when timestamps coincide.
- Application command inputs are typed internal contracts,
  not comprehensive untrusted-input parsers.
- Direct repository access can bypass application policies.
- React dependency injection and UI integration are pending.
- Permanent deletion and backup safeguards remain deferred.

## 12. Rules Classification

APPLICATION_CONVENTION.

This implementation introduces application orchestration
and workspace management, not Cyberpunk RED gameplay rules.

## 13. Phase 1.5 Handoff

Implement the Campaign Management UI using the existing
campaign application services.

Preserve revision protection, explicit error handling,
persistent selection and player-controlled lifecycle.

Do not duplicate domain rules inside presentation components.

No new dependencies or database migrations were introduced
during Phase 1.4.
