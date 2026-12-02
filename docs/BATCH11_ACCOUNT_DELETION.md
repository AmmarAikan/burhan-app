# Batch 11 — account deletion integration (work in progress)

Base: `b7c7d99138ef8a2210932d6c9c8a7cb815499392`. Branch: `codex/batch11-account-deletion-integration`.
Old PR #4 is preserved, not merged. Its selected deletion/UI/fence changes were applied to current main; current codecs, all nine serialized formats for seven tracks, listening validation and strict Firebase Admin token verification remain intact.

## Safety decisions

- Live deletion defaults OFF. No environment, rules or IAM change is authorized in this batch. Preview additionally requires an explicit single-UID server allowlist before any future pilot.
- DELETE requires exact written confirmation, literal consent, a verified/revocation-checked token, Google provider and auth_time within five minutes. Request-supplied target UIDs are rejected.
- Every profile/save/attempt-delete transaction reads the journal fence and checks the identity still exists. Batches delete only the verified owner's namespace, independent of attempt kind.
- Success requires absence of attempts, profile, Auth identity and journal. After Auth disappears, strict token verification cannot resume cleanup. Keep the fence; an authorized operator must verify the exact UID and journal operation, absence of identity/data, then finalize the minimal journal using the private recovery primitive. There is no public UID-based recovery endpoint.
- Browser storage, Speaking IndexedDB audio and downloaded JSON are not deleted automatically.

## Checkpoint

Foundation policy and codec tests: 6 passed. Integration, browser, emulator, build and live read-only audit are still pending. This checkpoint is not release acceptance.
