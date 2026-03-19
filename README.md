# Agent Skills Library

Node.js-first, cross-platform skills library for VS Code Copilot and compatible agent runtimes.

## Goals
- Keep one reusable catalog of skills.
- Install skills quickly to your preferred runtime folder.
- Support live demos with practical, educational, and fun examples.
- Keep repo public-safe with no embedded secrets.

## Why Not Only `.claude`?
This library is generic by default.

Primary profile for Copilot:
- `.github/skills`

Compatibility profiles:
- `.claude/skills`
- `.agents/skills`
- `~/.copilot/skills`
- `~/.claude/skills`
- `~/.agents/skills`

## Quick Start

```bash
npm install
node src/cli.js install --profile workspace-copilot
node src/cli.js list
node src/cli.js use skill-builder
```

Installed state and config are stored locally in `.agent-library/`.

## Commands
- `install [--profile <name>] [--catalog <path>]`
- `list [--catalog <path>]`
- `search <keyword> [--catalog <path>]`
- `use <name> [--profile <name>] [--catalog <path>]`
- `sync [--profile <name>] [--catalog <path>]`

## Included Demo Skills
- `skill-builder`: Educational meta-skill with questionnaire and tutorial mode.
- `skill-diagrammer`: Mermaid workflow and dependency diagrams.
- `slack-poster`: Slack posting skill with explicit confirmation and environment-based auth.
- `skill-retire`: Archives/marks skills as retired with migration notes.

## Scaffolded Backlog Skills
- `team-task-planner`: practical delivery planning for developer teams.
- `repo-onboarder`: setup guidance across repositories and machines.
- `presentation-builder`: creates presentation outlines and speaker notes.
- `boss-alert-demo`: playful, transparent focus-switch demo with runnable simulation mode.
- `slack-off-demo`: transparent break-mode browser demo with explicit return-to-focus action.
- `skill-test-harness`: one-by-one skill validation framework.

Roadmap for iterative refinement:
- [docs/skills-roadmap.md](docs/skills-roadmap.md)
- [docs/autoresearch-adaptation.md](docs/autoresearch-adaptation.md)
- [docs/skill-harness-runner.md](docs/skill-harness-runner.md)
- [docs/boss-alert-demo.md](docs/boss-alert-demo.md)
- [docs/slack-off-demo.md](docs/slack-off-demo.md)

Slack setup and test-channel walkthrough:
- [docs/slack-setup.md](docs/slack-setup.md)

## Live Demo Flow
1. `list` to show catalog.
2. `use skill-builder` and run questionnaire.
3. Use `tutorial-mode` in `skill-builder` to build a mini skill in slices.
4. `use skill-diagrammer` and generate a workflow visual.
5. Finish with `slack-poster` to send a real team update message.

See [docs/live-demo.md](docs/live-demo.md) and [docs/copilot-setup.md](docs/copilot-setup.md).
For Slack configuration details, see [docs/slack-setup.md](docs/slack-setup.md).
For cross-repository rollout, see [docs/multi-repo-setup.md](docs/multi-repo-setup.md).

## Security Notes
- Never commit secrets or tokens.
- Use environment variables for credentials.
- Keep generated resources scrubbed of private identifiers.

See [docs/security.md](docs/security.md).
