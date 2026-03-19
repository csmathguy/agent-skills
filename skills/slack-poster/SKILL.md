---
name: slack-poster
description: Post Slack messages on behalf of the user by preparing and optionally executing a Slack Web API request with explicit confirmation.
argument-hint: "[channel] [message] [--dry-run]"
user-invocable: true
disable-model-invocation: false
---

# Slack Poster

Post a message to Slack on behalf of the user, safely and transparently.

## Use Cases
- Send release updates to a channel.
- Post standup summaries.
- Notify a team about deployment or incident status.

## Setup
1. Create a Slack app and enable a bot user.
2. Add bot scopes: `chat:write` (required), plus `channels:read` or `groups:read` if you need discovery helpers.
3. Install the app to your workspace.
4. Export token in the shell using `SLACK_BOT_TOKEN`.
5. Start with a test channel and confirm posting permissions.
6. Use dry-run first, then send after explicit user confirmation.

Detailed setup steps: `docs/slack-setup.md`.

## Safety and Security
- Never ask for or store Slack tokens in files.
- Require token from environment variable only: `SLACK_BOT_TOKEN`.
- Require explicit user confirmation before any real post.
- Default to dry-run behavior when confirmation is missing.
- Print the exact payload before sending.

## Required Inputs
1. Target channel (channel ID like `C0123456789`, or user-provided channel alias).
2. Message text.
3. Optional thread timestamp (`thread_ts`).
4. Optional dry-run flag.

## Workflow
1. Validate inputs and confirm intent.
2. Build Slack API payload for `chat.postMessage`.
3. Show the request body and target channel to user.
4. Ask: "Send this message now?"
5. Only if user confirms, execute request.
6. Return API result summary and timestamp.

## API Contract
- Endpoint: `https://slack.com/api/chat.postMessage`
- Method: `POST`
- Auth header: `Authorization: Bearer $SLACK_BOT_TOKEN`
- Content-Type: `application/json`

## Dry-Run Output
In dry-run mode, return:
- Generated payload JSON.
- Equivalent `curl` command.
- Validation warnings if message is too long or channel is unclear.

Helper script location:
- `skills/slack-poster/resources/post-message.js`

## Failure Handling
- If token is missing, explain how to set `SLACK_BOT_TOKEN`.
- If API returns `ok: false`, show `error` and suggest next checks.
- Do not retry automatically without user approval.
