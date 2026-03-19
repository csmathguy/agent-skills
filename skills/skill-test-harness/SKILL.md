---
name: skill-test-harness
description: Create repeatable A/B-style evaluation loops, test plans, and result logs so skills can be refined with evidence over time.
argument-hint: "[skill-name] [smoke|functional|demo]"
user-invocable: true
disable-model-invocation: false
---

# Skill Test Harness

Scaffold skill for testing other skills one by one with comparable metrics.

## Goal
Standardize how each skill is validated before demos and team rollout.

## Core Principle
Use a fixed test set and a fixed scoring rubric so baseline and candidate runs are directly comparable.

## Workflow
1. Create a baseline run for the current skill behavior.
2. Define fixed test cases and scoring rubric.
3. Run candidate variant A/B against the same cases.
4. Score outcomes and mark each run as `keep`, `discard`, or `crash`.
5. Record findings and next experiment idea.

## A/B Loop Contract
1. Keep test inputs constant across runs.
2. Track at least these metrics:
	- task success rate
	- safety violations
	- response quality score
	- latency class (fast/medium/slow)
3. Decide outcome:
	- `keep`: clear improvement with acceptable risk
	- `discard`: no meaningful gain or quality regression
	- `crash`: unusable output or broken workflow
4. Log every run in `resources/results.tsv` format.

## Outputs
- Test matrix.
- Runbook script.
- Defect/improvement log template.
- A/B result table and recommendation.

## Runner Commands
Use the built-in harness CLI to create and score experiments:

1. Initialize skill harness artifacts:
	- `node src/cli.js harness init --skill <skill-name>`
2. Log a run:
	- `node src/cli.js harness log --skill <skill-name> --variant <baseline|candidate-A> --run-id <id> --success-rate <0..1> --safety-violations <n> --quality-score <0..10> --latency-class <fast|medium|slow>`
3. Summarize keep/discard/crash history:
	- `node src/cli.js harness report --skill <skill-name>`

Detailed usage: `docs/skill-harness-runner.md`.

## Next Iteration Ideas
- Generate reusable JSON test cases.
- Integrate with CI checks for markdown validations.
- Add compatibility matrix across profiles.
- Add lightweight statistical confidence checks for A/B outcomes.
