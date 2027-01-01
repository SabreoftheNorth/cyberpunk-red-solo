# Phase 3.2: Random Table Engine

Pure domain resolution uses the existing dice expression and dice result contracts. Table ranges must cover every reachable total exactly once. Stable namespaced IDs and positive integer revisions are application conventions. Results copy the selected entry, table metadata and dice values; TypeScript readonly is not runtime freezing.

The application service validates all batch definitions and manual inputs before automatic rolls. A random source failure may consume randomness without returning partial results; no persistence occurs in this batch.

Supported expressions are homogeneous sums of d6, d10 or d100 with an integer modifier. Mixed dice, arbitrary dice sizes, nested tables and content import validation are not implemented here. The official source for Open Questions is Single Player Mode printed page 13; the engine itself is an application convention. All fixtures are synthetic.

Later Phase 3 work added the registry, pack validation, UI and persistence. See [D](PHASE_3_5_D.md) for private pack coverage. See [recovery roadmap](RECOVERY.md) for open requirements and acceptance status.

## Phase 3.6 extension

The [linked pack contract](CONTENT_PACKS.md) adds exact-revision links.
The domain validates the graph and selects entries by ID. The application
resolves catalog results through TableService.start and follow. Direct
selection records origin selected and a null roll. A manual reading and
an automatic roll both keep the actual dice and their origin. Open
Questions use the same required-chain and follow-up services per attempt.
The chosen limits and continuation semantics are application conventions.
