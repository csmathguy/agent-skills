---
name: skill-builder
description: Build new agent skills with a guided questionnaire and a tutorial-mode that explains each step with the 5Ws (what, why, who, when, where).
argument-hint: "[skill-name] [--tutorial-mode]"
user-invocable: true
disable-model-invocation: false
---

# Skill Builder

Create or evolve a skill in small, teachable steps.

## Use Cases
- Build a new skill from scratch.
- Teach teammates how skills are structured.
- Convert rough ideas into reusable, discoverable skills.

## Safety and Privacy
- Never request or store secrets in skill files.
- For integrations, require environment variables and document them.
- Keep examples public-safe by default.

## Execution Modes

### Mode 1: Questionnaire (default)
Run this first in all sessions.

Ask the user these questions and summarize answers before generating files:
1. Skill name and one-line purpose.
2. Target users and context.
3. Trigger phrases users will type.
4. Inputs/arguments and expected outputs.
5. Constraints and safety guardrails.
6. Needed resources (templates, scripts, examples).
7. Should this be user-invocable only or also auto-invoked.
8. Dependencies on other skills, prompts, or agents.
9. Success criteria for testing.

After answers, present a concise build plan and ask for confirmation.

### Mode 2: Tutorial Mode
Enabled when argument includes `--tutorial-mode` or `tutorial-mode`.

Build incrementally and explain each step with 5Ws:
1. Create folder structure.
2. Create `SKILL.md` with frontmatter.
3. Add discovery-focused description.
4. Add instructions and workflow.
5. Add a resource template file.
6. Add optional helper script.
7. Add test checklist and sample invocation.

For each step, explain:
- What was added.
- Why it matters.
- Who benefits.
- When to change it.
- Where the file lives.

Pause after each step for user approval before continuing.

## Output Format
When generating a new skill, include:
- Final directory tree.
- Complete `SKILL.md`.
- Any resource/template files.
- A short validation checklist.

## Quality Checklist
- Folder name matches frontmatter `name`.
- Description is explicit enough for semantic discovery.
- No secrets in examples.
- Argument hint is present for guided usage.
- Instructions are deterministic and easy to follow.
