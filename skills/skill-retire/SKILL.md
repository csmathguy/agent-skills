---
name: skill-retire
description: Retire or archive a skill safely by creating a migration note, deprecation message, and replacement guidance.
argument-hint: "[skill-name] [replacement-skill]"
user-invocable: true
disable-model-invocation: false
---

# Skill Retire

Use this skill when a skill should be deprecated without breaking team workflows.

## Workflow
1. Confirm the skill name to retire.
2. Identify replacement skill or fallback path.
3. Generate deprecation note template.
4. Generate migration steps for current users.
5. Generate changelog entry and communication draft.

## Output
- `DEPRECATION.md` template content.
- Team announcement draft.
- Migration checklist.

## Safety
- Do not delete source files automatically.
- Require explicit user confirmation before any destructive suggestion.
