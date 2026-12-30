# Campaign Persistence Implementation

## 1. Status

Milestone: Phase 1.3 - Campaign Persistence

Status: Implemented, pending final acceptance.

## 2. Architecture

The application defines CampaignRepositoryPort.

Infrastructure implements DexieCampaignRepository.

Campaign domain operations remain independent of
persistence, browser APIs and database implementation.

## 3. Persistence Schema

Campaign records use strict Zod structural validation
followed by existing campaign domain validation.

Unknown properties and inconsistent lifecycle metadata
are rejected.

Optional undefined properties are normalized to absence.

Stored campaign identifiers must use canonical lowercase
UUID representation.

## 4. Database Migration

Logical database version: 2.

Version 1 migration remains unchanged.

Version 2 adds the campaigns table.

Primary key: id.

Secondary indexes:

- status
- approach
- createdAt
- updatedAt

Existing metadata, campaign events and indexes are
preserved. Legacy orphan campaign events are retained.

No automatic database reset is permitted.

## 5. Repository Contract

Operations:

- create(campaign)
- getById(id)
- list()
- update(campaign, expectedRevision)

Creation requires draft status, revision one and
matching creation and update timestamps.

Duplicate campaign names are permitted.

Archived campaigns remain retrievable.

Lists are ordered by creation timestamp and identifier.

Permanent deletion is not implemented.

## 6. Revision Protection

Updates require an existing campaign and matching
expected revision.

Incoming revisions must increment by exactly one.

Creation timestamps remain immutable.

Update timestamps cannot move backwards.

Revision comparison and replacement occur inside
one read-write transaction.

## 7. Error Handling

- Invalid input: VALIDATION_ERROR
- Missing campaign: NOT_FOUND
- Duplicate identifier: CONFLICT
- Stale revision: CONFLICT
- Corrupted stored record: PERSISTENCE_ERROR

Corrupted records are not silently repaired or deleted.

Listing fails explicitly if a stored record is invalid.

## 8. Composition Integration

Production dependencies expose the campaign repository
through dependencies.campaigns.

Campaign records and campaign events share the same
database and transaction adapter.

Related writes can commit or roll back atomically.

Application services must propagate failed repository
results to the enclosing transaction.

## 9. Verification

Owner-reported checkpoint results:

| Checkpoint | Passing tests |
| --- | --- |
| Phase 1.2 baseline | 731 |
| A - Schema and port | 794 |
| B - Migration | 806 |
| C - Repository | 845 |
| D - Composition | 858 |

Final checkpoint includes additional identifier
integrity regression tests and browser acceptance.

Automated persistence tests use isolated simulated
IndexedDB databases.

## 10. Remaining Limitations

Repository operations do not independently enforce
every domain lifecycle transition.

Application services must invoke domain operations
before persisting changes.

Existing campaign import and restoration require
a separate future workflow.

Transaction scope currently includes all database tables.

Persistent workspace selection remains outstanding.

Backup, recovery and permanent deletion safeguards
remain deferred.

## 11. Rules Provenance

Classification: APPLICATION_CONVENTION.

Persistence, revision protection and database migration
do not alter official Cyberpunk RED mechanics.

## 12. Phase 1.4 Handoff

Campaign application services may use the repository,
execution contexts, event factory and transaction port.

Phase 1.4 requires separate owner authorization.
