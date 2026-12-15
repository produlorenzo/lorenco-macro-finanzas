# Repository instructions

This is the public website repository. Keep editorial review packages, internal instructions, approval receipts, research logs and credentials in an authenticated private workspace, never in this repository (including branches, PRs and GitHub Actions artifacts).

## Safe editorial integration
- Use the authorized private editorial skill for research, writing and approvals. Do not infer approval from a GitHub branch, a file name or a passing test.
- Use a private immutable package containing one draft MDX, its cover, and referenced charts. Record SHA-256 and size of every file. Recover and compare bytes before planning publication.
- The technical pilot is in scripts/editorial; read its README. Run its tests before changing publication code.
- Check the actual MDX schema in lib/posts.ts and categories in lib/categories.ts. Run the website build before any production update.
- Do not edit existing published content or push to main during a pilot. No automated production changes until a real authorized revision and a verified preview demonstrate the complete flow.
- Publication, when separately authorized, is one atomic commit of only the final article and approved public assets; verify the remote commit and production rendering before declaring success.
