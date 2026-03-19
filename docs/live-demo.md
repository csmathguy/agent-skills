# Live Demo Runbook

## Pre-flight
1. `npm install`
2. `node src/cli.js install --profile workspace-copilot`
3. `node src/cli.js list`
4. `node src/cli.js use skill-builder`
5. `node src/cli.js use skill-diagrammer`
6. `node src/cli.js use slack-poster`
7. Configure Slack token and test channel using `docs/slack-setup.md`
8. Optional fun closer: `npm run boss:demo`
9. Optional transparent parody demo: `npm run slack-off:demo`

## Demo Sequence
1. Explain single catalog and multi-profile install strategy.
2. Show `list` output.
3. Invoke `skill-builder` questionnaire.
4. Re-run `skill-builder` with tutorial mode:
   - Folder
   - SKILL frontmatter
   - Instructions
   - Resource
   - Validation
5. Invoke `skill-diagrammer` to render a Mermaid workflow.
6. End with `slack-poster` by showing dry-run payload, then posting to test channel after explicit confirmation.
7. Optional closing laugh: run `boss-alert-demo` simulation and type the trigger phrase live.

## Fallback Plan
- If network is unstable, only use local sources from this repo.
- Keep one pre-generated diagram in notes.
- Keep one pre-filled questionnaire sample.
