---
name: slack-off-demo
description: Start a transparent break-mode demo that opens a playful page and explicitly switches back to a real focus checklist when the user returns to work.
argument-hint: "[video-url] [return-to-focus]"
user-invocable: true
disable-model-invocation: false
---

# Slack Off Demo

Run a lighthearted, transparent break-mode demo for presentations.

## Boundaries
- No stealth behavior.
- No background monitoring.
- No hidden microphone monitoring.
- No fake productivity behavior.
- No covert closing or hiding of user activity.
- Return-to-focus is explicit and visible.

## Workflow
1. Start the local demo server.
2. Show a playful video or link (remote URL or local file).
3. Optionally open the break-mode page in the browser.
4. Start an explicit microphone action-word listener in the terminal (defaults to `mickey`).
5. When the user explicitly clicks return-to-focus, or triggers the action word, switch to a focus page.
6. Optionally open the focus checklist in VS Code.

## Helper Files
- `skills/slack-off-demo/resources/start-slack-off-demo.js`
- `skills/slack-off-demo/resources/focus-checklist.md`
- `docs/slack-off-demo.md`
