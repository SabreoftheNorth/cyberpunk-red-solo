# Campaign Workspace Integration

Status: Accepted (Phase 1.12).

## Implementation

- Persistent campaign-scoped narrative selection.
- Chapter, mission and scene navigation.
- Campaign ownership and parent relationship validation.
- Active session derived from session lifecycle.
- Mission and objective progress summaries.
- Explicit recovery from invalid stored selections.
- Selection changes do not modify narrative lifecycles.
- Selection changes do not generate campaign events.
- Overview and Missions routes share the workspace.

## Acceptance

- Automated verification: 1,753 tests across 91 files.
- Owner manual acceptance: 12/12.
- Database schema remains version 8.

## Classification

Workspace navigation and persistence are application
conventions, not official Cyberpunk RED gameplay rules.
