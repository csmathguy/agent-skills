# Security and Public Repo Rules

## Non-negotiables
- No secrets in committed files.
- No private customer, employee, or environment data in examples.
- No hidden or deceptive behavior in skills.

## Credentials
Use environment variables for external integrations, for example:
- `SLACK_BOT_TOKEN`
- `GITHUB_TOKEN`

Do not log token values.

For Slack setup and least-privilege scope guidance, see [slack-setup.md](slack-setup.md).

## Review Checklist Before Commit
1. Search for keys, tokens, passwords, or secrets.
2. Confirm generated examples are synthetic.
3. Confirm docs do not include private URLs or IDs.
4. Confirm local-only files are ignored in `.gitignore`.
