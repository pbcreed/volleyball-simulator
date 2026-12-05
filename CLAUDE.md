@AGENTS.md

## Claude only
- After a change merges to `main`, Claude may publish `game/index.html` to the live claude.ai artifact (https://claude.ai/artifact/TcVAgkJbxQByWYB9u6gA2C). Leave `capabilities` out of the publish call so the `db` capability carries forward. Read the live version first. If it has changes that `main` doesn't (Option B, decided by Eli 2026-12-03):
  - Copy them into a `claude/live-page-sync-<date>` branch, combined with `main`.
  - If the two versions clash, keep both changes where possible; otherwise keep `main`'s version and report what was dropped.
  - If `npm test` passes, merge the pull request, then publish.
  - If the tests fail, don't merge or publish; report it.
- The claude.ai Project ("Volleyball Sim") keeps copies of the docs: `claude/roadmap.md`, `claude/volley-game-handoff.md`, `claude/github-and-desktop.md` and `claude/project-instructions.md`. `claude/roadmap.md` comes from `docs/roadmap.md` and `claude/volley-game-handoff.md` from `docs/handoff.md`; the other two live only in the Project. Only a Claude session attached to the Project can write these copies. Such a session refreshes a copy when a merge has changed its source doc. A session without the Project leaves them alone and doesn't report it as a problem: Eli or a Project session refreshes them later. `docs/` on `main` wins if they differ.
- "Sync my real week" is a claude.ai task (Quest Log + Postgame Report into the `reallife/latest` db doc). It never touches this repo.
