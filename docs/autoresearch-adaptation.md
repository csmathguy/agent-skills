# Autoresearch Adaptation for Skill Testing

This note captures what `karpathy/autoresearch` is and how to adapt its ideas to this skills library.

## What `autoresearch` is
`autoresearch` is an autonomous experiment loop for improving an LLM training script.

Core mechanics in that repo:
- One file is modified per experiment (`train.py`).
- Fixed training budget per run (5 minutes).
- Fixed evaluation metric (`val_bpb`) so runs are comparable.
- Keep/discard/crash decision per experiment.
- Continuous loop with result logging.

## What to borrow for skills
For skill engineering, we can reuse the methodology even though the domain differs.

1. Fixed benchmark set
- Define a stable test case set for each skill.
- Do not change test inputs between baseline and candidate comparisons.

2. Fixed scoring rubric
- Use consistent scoring dimensions:
  - success rate
  - safety violations
  - quality score
  - latency class

3. Keep/discard/crash outcomes
- `keep`: meaningful improvement and no unacceptable regressions.
- `discard`: no meaningful gain or introduces regressions.
- `crash`: output unusable or workflow breaks.

4. Logged experiment history
- Keep a TSV log for runs and outcomes.
- Keep a short scorecard summary for each candidate.

## Implemented in this repo
- Skill: `skills/skill-test-harness/SKILL.md`
- Templates:
  - `skills/skill-test-harness/resources/results.tsv`
  - `skills/skill-test-harness/resources/test-cases.template.json`
  - `skills/skill-test-harness/resources/scorecard.template.md`

## Suggested first usage
1. Pick one target skill, starting with `skill-builder`.
2. Create 8-12 test cases using the template JSON.
3. Run baseline scoring and log it.
4. Make one change only.
5. Re-run tests and compare.
6. Decide keep/discard/crash.

## Why this helps
This turns skill iteration from opinion-based edits into evidence-based improvements.
