# Copilot Setup

## Recommended Profile
For VS Code Copilot, use the workspace profile:

```bash
node src/cli.js install --profile workspace-copilot
```

This installs skills under `.github/skills`.

## Alternative Profiles
- `workspace-claude` -> `.claude/skills`
- `workspace-agents` -> `.agents/skills`
- `user-copilot` -> `~/.copilot/skills`
- `user-claude` -> `~/.claude/skills`
- `user-agents` -> `~/.agents/skills`

## Auto Discovery Tips
- Ensure each skill folder name matches `name` in frontmatter.
- Keep `description` explicit and task-oriented for semantic matching.
- Use slash invocation as fallback: `/skill-builder`, `/skill-diagrammer`, etc.

## Optional Settings
If you want custom skill locations, configure VS Code settings:

```json
{
  "chat.agentSkillsLocations": [
    ".github/skills",
    ".claude/skills",
    ".agents/skills"
  ]
}
```

If working in nested repos, enable parent discovery:

```json
{
  "chat.useCustomizationsInParentRepositories": true
}
```
