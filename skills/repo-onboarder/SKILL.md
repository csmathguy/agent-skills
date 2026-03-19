---
name: repo-onboarder
description: Create a step-by-step onboarding guide to connect this skills library to additional repositories and developer machines.
argument-hint: "[repo-path-or-url] [workspace|user-profile]"
user-invocable: true
disable-model-invocation: false
---

# Repo Onboarder

Scaffold skill for rolling out this library across repositories and computers.

## Goal
Make setup repeatable for teams and new machines.

## Workflow
1. Detect target environment and preferred profile.
2. Generate setup steps for install and first use.
3. Produce validation commands and troubleshooting checklist.
4. Capture deviations for organization-specific standards.

## Outputs
- Onboarding checklist.
- Command sequence.
- Troubleshooting notes.

## Next Iteration Ideas
- Generate per-OS scripts.
- Export setup output as markdown or ticket comment.
- Validate profile paths and permissions automatically.
