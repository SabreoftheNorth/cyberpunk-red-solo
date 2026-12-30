# Phase 1.5 — Campaign Management UI

Status: Accepted

## Delivered capabilities

- React application dependency injection.
- Shared campaign workspace controller.
- Campaign library with search, filtering, and sorting.
- Campaign creation and editing forms.
- Campaign lifecycle controls and confirmation dialogs.
- Persistent campaign selection and explicit clearing.
- Selected campaign integration with navigation and Overview.
- Loading, error, empty, and busy states.
- Stale revision conflict handling.
- Campaign Manager registered as an available module.

## Architecture

Presentation accesses campaign operations through application services.
The workspace controller coordinates commands and queries without
implementing domain rules or accessing IndexedDB directly.

IndexedDB remains the authoritative source of persistent campaign data.
Campaign selection is independent of campaign lifecycle status.

Successful mutations refresh workspace state. Concurrent mutations
within the controller are prevented through a mutation lock.

## Verification

- 58 test files passed.
- 1023 tests passed.
- 15 new campaign presentation tests.
- 8 new workspace persistence integration tests.
- Type checking, linting, production build, and formatting passed.
- Owner confirmed functional and shell browser acceptance.

## Known limitations

- Integration tests use simulated IndexedDB.
- Native dialog methods are simulated in jsdom.
- Cross-tab workspace changes do not refresh automatically.
- Revision conflicts require reopening the editor.
- Mission and session context remain unimplemented.
- Permanent deletion and backup safeguards remain deferred.
- No database migration was required in this batch.

## Next batch

Phase 1.6 — Campaign Participants.
