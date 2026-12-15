# Editorial integration pilot

This public code contains only technical validation. The editorial instructions and review state belong in a private Codex workspace. No live automation is enabled by this branch.

## Run
- `node --test scripts/editorial/verify-package.test.mjs`
- `node scripts/editorial/verify-package.mjs PRIVATE_DIR MANIFEST_JSON [APPROVAL_JSON]`

Manifest v1: schema=1, cycle (slug-safe identifier), slug, revision (positive integer), files (array of path, role [note/cover/chart], size, sha256). Paths are relative to the private package root and match repository targets. Exactly one note and one cover. The note must still be draft. Both /images/ and /images/notas/ asset paths are supported. The manifest hash binds the exact serialized manifest (JSON.stringify, preserving key order); never reorder after presentation.

Approval receipt: cycle, revision, manifestHash (from validation), reference (actual explicit human approval recorded by trusted private orchestrator), date (local publication date). The verifier is not an identity or authorization service: the caller must verify the receipt is authentic. A publication plan returns hashes, not a commit. Only the date and status in the draft note change; cover and charts remain byte-identical.

## Remaining integration
The actual private editor and runtime must handle image decoding/aspect ratio, YAML and MDX compilation, research and visualization correctness, approval identity, immutable storage and resume. Use existing project build (npm run build) in an isolated checkout, then preview. For final publication compare current HEAD and target paths, stop on conflicts, and push one atomic non-force commit. Verify the deployment SHA, article, cover and all charts, then close the private cycle. Retry from durable state rather than regenerating assets. Never put unapproved material or private logs in this public repository.

The legacy incoming/approved ZIP workflow remains unchanged and is not used by this pilot; it accepts a narrower asset path than this validator. A later integration must choose a single authorized publication path and test it before replacing any live workflow.
