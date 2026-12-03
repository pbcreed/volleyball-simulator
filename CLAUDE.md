@AGENTS.md

## Claude only
- After a change merges to `main`, Claude may publish `game/index.html` to the live claude.ai artifact (https://claude.ai/artifact/TcVAgkJbxQByWYB9u6gA2C). Leave `capabilities` out of the publish call so the `db` capability carries forward. Read the live version first; if it differs from `main`, bring those changes into the repo before publishing.
- The claude.ai Project ("Volleyball Sim") keeps copies of the docs: `claude/roadmap.md`, `claude/volley-game-handoff.md`, `claude/github-and-desktop.md` and `claude/project-instructions.md`. After anything merges, refresh those copies from `main`. `docs/` on `main` wins if they differ.
- "Sync my real week" is a claude.ai task (Quest Log + Postgame Report into the `reallife/latest` db doc). It never touches this repo.
