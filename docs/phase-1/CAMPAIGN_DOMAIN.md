# Campaign Domain Implementation

## 1. Status

Milestone: Phase 1.2 - Campaign Domain

Status: Accepted by the owner.

Date: 2026-12-30

Requirements: CAMPAIGN_REQUIREMENTS.md

## 2. Architecture

The campaign domain resides in src/domain/campaign.

It is independent of presentation, application services,
persistence, browser APIs and external randomness.

Identifiers and timestamps are supplied by callers.

Shared domain primitives provide identity, metadata,
validation, revision handling and typed results.

## 3. Module Structure

- campaign.constants.ts
- campaign.types.ts
- campaign.validation.ts
- campaign.ts
- campaign-lifecycle.ts
- index.ts

The index module exposes the public campaign domain API.

## 4. Entity Contract

Campaign combines:

- EntityMetadata<'campaign'>
- CampaignDetails
- CampaignLifecycle

Campaign metadata:

- id
- createdAt
- updatedAt
- revision

Campaign details:

- name
- description
- approach
- setting
- settingYear (optional)
- startingLocation (optional)
- notes

Campaign lifecycle:

- status
- archivedFromStatus (required only when archived)

CampaignId is reused from the shared domain.

## 5. Campaign Approaches

Supported approaches:

- authored
- emergent
- hybrid

The approach describes campaign organization.

It does not enforce a particular narrative structure or
automatically generate narrative content.

## 6. Validation Policy

Field limits:

| Field | Constraint |
| --- | --- |
| Name | 1-120 characters |
| Description | 0-10000 characters |
| Setting | 0-200 characters |
| Starting location | Optional, 1-200 characters |
| Notes | 0-50000 characters |
| Setting year | Optional integer, 1-9999 |

Name, setting and starting location are trimmed.

Descriptions and notes preserve narrative whitespace.

Text lengths follow JavaScript string length semantics.

Campaign identifiers and timestamps follow shared domain
validation rules.

Campaign entity validation rejects inconsistent archive
metadata and non-normalized descriptive identifiers.

Validation returns typed domain results.

## 7. Creation

Public operation:

    createCampaign(id, input, timestamp)

Creation requires a campaign identifier, name, approach
and timestamp.

Unspecified description, setting and notes default to
empty strings.

Unspecified optional fields remain absent.

Initial lifecycle status is draft.

Initial revision is one.

Creation does not generate identifiers or timestamps.

Duplicate campaign names are permitted.

## 8. Editing

Public operation:

    updateCampaign(campaign, input, timestamp)

Editing preserves identity, creation timestamp and status.

Omitted fields remain unchanged.

Explicit null clears settingYear or startingLocation.

Cleared optional fields are removed from the resulting
entity rather than retained as null or undefined.

Archived campaigns cannot be edited until restored.

Successful editing increments the revision, including
explicitly submitted empty edits.

Invalid updates do not partially modify the entity.

## 9. Lifecycle

Ordinary transitions:

| Current status | Permitted targets |
| --- | --- |
| draft | active |
| active | paused, completed |
| paused | active |
| completed | active |
| archived | None |

Same-status transitions are rejected.

Public operations:

- canTransitionCampaign
- transitionCampaign
- activateCampaign
- pauseCampaign
- completeCampaign
- archiveCampaign
- restoreCampaign

Activation also supports resuming paused campaigns and
reopening completed campaigns.

Ordinary transitions cannot archive or restore campaigns.

## 10. Archive and Restore

Any non-archived campaign can be archived.

Archiving preserves descriptive information and records
the previous lifecycle status.

Repeated archiving is rejected.

Restoration is permitted only for archived campaigns.

Restoration returns to the recorded previous status and
removes archivedFromStatus from the resulting entity.

Archive and restore increment the entity revision.

Neither operation deletes campaign information.

## 11. Revision and Timestamp Policy

All successful mutations increment the revision.

Multiple mutations may occur within the same millisecond.

Mutation timestamps cannot precede the previous update.

Revision overflow is rejected.

Revision values do not independently enforce concurrent
write protection.

Persistent conflict detection belongs to Phase 1.3.

## 12. Rules Provenance

Campaign lifecycle states, field limits, metadata,
revision handling and archive policies are application
conventions.

They are not presented as official Cyberpunk RED rules.

The domain preserves player authority over campaign
organization and narrative outcomes.

No dice, combat, oracle or other gameplay mechanics are
introduced by this milestone.

## 13. Testing

Campaign test modules:

- campaign-validation.test.ts
- campaign-creation.test.ts
- campaign-editing.test.ts
- campaign-lifecycle.test.ts

Owner-confirmed checkpoint results:

| Checkpoint | Total passing tests |
| --- | --- |
| Phase 0 baseline | 564 |
| Phase 1.2 A | 613 |
| Phase 1.2 B | 671 |
| Phase 1.2 C | 731 |

Campaign-specific tests added: 167.

Coverage includes field boundaries, normalization,
metadata validation, creation, editing, lifecycle
transitions, archive restoration, revision overflow,
timestamp ordering and input immutability.

These tests do not establish exhaustive runtime coverage
of arbitrary external data.

## 14. Known Boundaries

The domain operates on typed inputs.

Persistence schemas must independently validate
untrusted stored and imported records.

Campaign ownership relationships are not yet implemented
for narrative child entities.

Persistent uniqueness and revision conflict detection
are not yet implemented.

Campaign lifecycle is independent of workspace selection.

No automatic child lifecycle transitions are implemented.

Permanent deletion remains deferred under the approved
scope amendment.

## 15. Persistence Handoff

Phase 1.3 must preserve the existing database and its
version 1 records.

Expected work includes:

- Campaign persistence schema.
- Campaign repository port.
- Dexie campaign repository.
- Database schema version 2 migration.
- Persistent revision conflict detection.
- Repository and migration integration tests.
- Composition root integration.

No database migration is authorized by this document.

Phase 1.3 requires separate owner authorization.
