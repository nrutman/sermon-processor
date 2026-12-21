# Test suite review

Reviewed all 25 test files against implementation and coverage on December 20, 2026. Review questions live in [AGENTS.md](../AGENTS.md#testing). This document
records the audit decisions, not a coverage target or substitute for future review.

## High-value cases added

- `audio/__tests__/handling-noise.test.ts`: isolate speech overlap using the same
  high-confidence, quiet-bounded burst that is otherwise removable. Separately
  exercise noisy-boundary rejection without speech overlap masking it.
- `audio/__tests__/analyze.test.ts`: withhold room-tone profiles when every sample
  overlaps speech or is shorter than one second.
- `audio/__tests__/loudness.test.ts`: both loudness tolerance boundaries, excessive
  loudness, missing FFmpeg measurements, and non-finite values in each measurement
  field. Keep the exact true-peak ceiling check.
- `wordpress/__tests__/publication.test.ts`: recover an incomplete legacy receipt
  with full multi-book scripture and no recorded post/media IDs, preserve local
  audio and QC bytes, and independently verify the repaired draft. Retain separate
  tests for HTTP 403/404, confirmed rollback, and unrelated stale URLs.
- `process/__tests__/process-sermon.integration.test.ts`: recognize `espeak-ng`,
  which CI installs, instead of silently skipping speech regression coverage when
  only that executable is available. Keep `say` and legacy `espeak` support.

## Simplification and isolation

- `audio/__tests__/render.test.ts` uses validated processing defaults rather than
  repeating two large nested option objects. Default-value assertions remain in
  `config/__tests__/schema.test.ts`, whose repeated valid request setup is shared.
- Handling-noise positive and negative fixtures share the same bounded burst.
- Temp directories are cleaned after each test in handling-noise, transcription,
  WordPress client/draft, and processing failure suites, including failed tests.
- `config/__tests__/transcription-config.test.ts` supplies its isolated directory
  when testing configured models, rather than reading the developer's env files.

## Low-value coverage removed

- Duplicate `existing audio` repair table row. The dedicated HTTP 200 test checks
  the same path with a more specific error assertion.
- Handling-noise inode assertions. Byte-preserving stage output and lack of DSP
  calls are the contract; hard linking rather than copying is not.

## Remaining files reviewed and retained

All paths below are under `src/`. Distinct safety paths were retained even when
setup resembles another test.

| Test file                                         | Decision                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `audio/__tests__/codec-gain.test.ts`              | Keep separate PCM and MP3 peak-margin guards and floor checks.                        |
| `audio/__tests__/metadata.test.ts`                | Keep aggregate technical/tag/artwork rejection and real integration success coverage. |
| `audio/__tests__/probe.test.ts`                   | Keep supported container and missing-stream checks.                                   |
| `audio/__tests__/runtime.test.ts`                 | Keep distinct missing-filter and missing-encoder diagnostics.                         |
| `config/__tests__/output-config.test.ts`          | Keep both env precedence levels and filename validation.                              |
| `config/__tests__/planning-center-config.test.ts` | Keep optional Service Type versus required credentials.                               |
| `config/__tests__/wordpress-config.test.ts`       | Keep HTTPS credential protection and normalization.                                   |
| `planning-center/__tests__/client.test.ts`        | Keep pagination/authentication, explicit plan, and service error contracts.           |
| `planning-center/__tests__/sermon-plan.test.ts`   | Keep ambiguous date/preacher and wrong-date refusal, not only happy-path extraction.  |
| `metadata/__tests__/sermon-metadata.test.ts`      | Keep Unicode metadata and non-Sunday date behavior.                                   |
| `process/__tests__/checkpoint.test.ts`            | Keep atomic-write failure and individual source/artwork/premaster fingerprints.       |
| `wordpress/__tests__/publication-cli.test.ts`     | Keep approval separation, explicit repair selection, and invalid adoption IDs.        |
| `__tests__/cli.test.ts`                           | Keep CLI wiring and rejection of publishing outside receipt workflow.                 |

## Follow-up opportunities

These are not claims that every branch is covered:

- Add a first-Series partial-draft recovery fixture with uploaded artwork rollback.
- Test transcript-gap duration transitions immediately below, at, and above both
  limits; preserve existing low-confidence word and VAD-disagreement cases.
- Expand WordPress multipart error coverage for rejected HTTP responses and
  malformed JSON, beyond the existing connection-failure case.
- Add a focused public Planning Center pagination test for included-resource
  deduplication if that behavior changes.

Do not remove the separate linear PCM recovery, dynamic PCM recovery, codec-loss
correction, or peak-retry integration tests. They pass through different audio
paths and each protects a distinct independently verified delivery gate.
