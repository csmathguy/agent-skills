# Slack Setup Guide

This guide gets `slack-poster` ready for a safe demo using a test channel.

## 1. Create a Slack App
1. Open `https://api.slack.com/apps`.
2. Click **Create New App**.
3. Choose **From scratch**.
4. Select your workspace.

## 2. Enable Bot Token Scopes
In **OAuth & Permissions**, add bot scopes:
- `chat:write` (required)
- `channels:read` (optional)
- `groups:read` (optional)

## 3. Install App to Workspace
1. In **OAuth & Permissions**, click **Install to Workspace**.
2. Copy the **Bot User OAuth Token** (`xoxb-...`).

## 4. Create a Test Channel
1. Create channel such as `#agent-skills-demo`.
2. Invite the bot to the channel.
3. Open channel details and copy Channel ID (starts with `C`).

## 5. Configure Token Locally
Use environment variables only.

PowerShell:
```powershell
$env:SLACK_BOT_TOKEN = "xoxb-your-token"
```

Bash/zsh:
```bash
export SLACK_BOT_TOKEN="xoxb-your-token"
```

## 6. Dry-Run First
Run from repo root:

```bash
node skills/slack-poster/resources/post-message.js --channel C0123456789 --message "Hello from agent-skills demo"
```

This prints payload only and does not send.

## 7. Send the Message

```bash
node skills/slack-poster/resources/post-message.js --channel C0123456789 --message "Hello from agent-skills demo" --send
```

## 8. Optional Thread Reply

```bash
node skills/slack-poster/resources/post-message.js --channel C0123456789 --message "Follow-up update" --thread-ts 1711123.1234 --send
```

## Troubleshooting
- `missing_scope`: Add required scopes and reinstall app.
- `not_in_channel`: Invite bot to the channel.
- `channel_not_found`: Use channel ID, not display name.
- `invalid_auth`: Rotate token and re-export environment variable.

## Demo Tip
Use a dedicated test channel and post a short status update first. Keep one prepared fallback message for live demos.
