# Skill Harness Runner

The CLI now includes a runnable harness workflow for A/B-style skill evaluation.

## Commands

Initialize a harness workspace for one skill:

```bash
node src/cli.js harness init --skill skill-builder
```

Log a candidate run:

```bash
node src/cli.js harness log \
  --skill skill-builder \
  --variant candidate-A \
  --run-id candidate-001 \
  --success-rate 0.92 \
  --safety-violations 0 \
  --quality-score 8.7 \
  --latency-class medium \
  --notes "Improved discovery wording"
```

Show run summary:

```bash
node src/cli.js harness report --skill skill-builder
```

## Output Location
By default, each skill harness is stored under:
- `.agent-library/harness/<skill-name>/`

Generated files:
- `test-cases.json`
- `scorecard.md`
- `results.tsv`

## Decision Model
If `--status` is not provided on log, status is inferred:
- `crash`: success rate or quality score is zero
- `keep`: not worse than baseline on success/quality/safety
- `discard`: otherwise

## Suggested Team Process
1. Initialize harness for target skill.
2. Fill test cases and baseline scores.
3. Make one skill change.
4. Log candidate run.
5. Use report output to decide keep/discard.
