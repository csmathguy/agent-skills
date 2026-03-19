# Multi-Repo Setup

Use this when you want to consume the same skills library from other repositories.

## Option A: Keep `library.yaml` in this repo (recommended)
In another repo:

```bash
node /path/to/agent-skills/src/cli.js install --catalog /path/to/agent-skills/library.yaml --profile workspace-copilot
node /path/to/agent-skills/src/cli.js list --catalog /path/to/agent-skills/library.yaml
node /path/to/agent-skills/src/cli.js use skill-builder --catalog /path/to/agent-skills/library.yaml
```

This treats your `agent-skills` repo as the central catalog source.

## Option B: Use a GitHub clone of the library repo
1. Clone this repo on the target machine.
2. Run install from the cloned repo root.
3. Use `workspace-copilot` or `user-copilot` based on your preference.

## Profile Guidance
- `workspace-copilot`: skills installed into the current repo at `.github/skills`.
- `user-copilot`: skills installed globally into `~/.copilot/skills`.

## Recommended Team Pattern
1. Keep this library repo versioned and reviewed.
2. Use `repo-onboarder` to generate per-repo setup checklists.
3. Use `skill-test-harness` to verify skills after install.

## Validation Commands
```bash
node src/cli.js list
node src/cli.js search skill
node src/cli.js use skill-diagrammer
node src/cli.js sync
```
