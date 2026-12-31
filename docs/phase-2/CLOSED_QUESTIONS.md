# Closed Questions Oracle

Phase 2 is functionally accepted. The milestone notes below describe
the original scope and verification status at the time of writing.
See [Phase 2 acceptance](PHASE_2_ACCEPTANCE.md) and RULES_REFERENCE.md
for the subsequent handoff and verified page mappings.

## Historical milestone notes

Phase 2.4 implementation; verification and owner acceptance pending.

Official source: Cyberpunk RED Single Player Mode, printed pages 12–13 (table also on p. 32). Five probability categories, five outcomes, one ordinary d100. The domain uses inclusive upper thresholds. Certain and Impossible are not deterministic. No critical skill-check mechanic applies.

Application conventions: nonblank question, trimmed text limited to 10,000 characters, stable outcome identifiers, explicit automatic/manual origin, validation before automatic rolling. Results preserve question, probability, die and outcome. Narrative interpretation remains with the player. No automatic campaign changes.

Tests cover all 500 probability/roll combinations, invalid inputs and application randomness behavior. UI, interpretation editing, persistent history and explicit overrides are deferred to Phase 2.5. No database changes.
