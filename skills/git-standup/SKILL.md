---
name: git-standup
description: Generate a daily standup summary from recent git commits, grouped by date, with configurable author filter, output format, and delivery (console, clipboard, or file).
argument-hint: "[--since <date>] [--author <email>] [--format markdown|text] [--output console|clipboard|file]"
user-invocable: true
disable-model-invocation: false
---

# Git Standup

Pull recent commits from the current git repository and format them as a standup summary.

## What it does
1. Resolves the author (from `--author`, or `git config user.email`, or all authors).
2. Runs `git log --since <date> --author <email> --pretty=format:%ad|%s --date=short`.
3. Groups commits by date.
4. Formats as markdown (default) or plain text.
5. Delivers to console (default), clipboard, or a file.

## Helper Files
- `skills/git-standup/resources/git-standup.js`

## Example Invocations
```
# Default: yesterday, current user, markdown, print to console
node skills/git-standup/resources/git-standup.js

# Last 3 days, all authors, copy to clipboard
node skills/git-standup/resources/git-standup.js --since "3 days ago" --all-authors --output clipboard

# Specific author, plain text, save to file
node skills/git-standup/resources/git-standup.js --author "alice@example.com" --format text --output file --file my-standup.txt
```
