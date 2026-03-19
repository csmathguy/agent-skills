---
name: boss-alert-demo
description: Run a playful, opt-in demo that can trigger a productivity context switch cue and bring focus back to coding workflows.
argument-hint: "[trigger-phrase] [simulation|voice]"
user-invocable: true
disable-model-invocation: false
---

# Boss Alert Demo

Lighthearted demo scaffold for showing local automation.

## Important Guardrails
- This is opt-in and transparent.
- No stealth, surveillance, or hidden behavior.
- User explicitly starts and stops listening modes.
- Use a test phrase and test scenario only.

## Modes
### Simulation mode (default)
- Simulate trigger phrase input from keyboard.
- Show how automation would switch to a coding context.
- Open a visible checklist target so the effect is obvious to the audience.

### Voice mode (optional future)
- Local wake phrase detection only after explicit consent.
- No cloud upload of microphone data by default.
- Clear on-screen indicator while listening.

## Workflow
1. Ask for trigger phrase (example: "Hi Mickey").
2. Confirm user consent and mode.
3. Wait for trigger.
4. On trigger, run a visible "focus switch" action (for example, open a coding checklist).
5. Log demo events for replay.

## Setup
1. Start in simulation mode.
2. Run the helper script from the repo root.
3. Type the trigger phrase into the terminal when prompted.
4. Verify the checklist opens and the event is written to the local log.

Helper files:
- `skills/boss-alert-demo/resources/simulate-focus-switch.js`
- `skills/boss-alert-demo/resources/focus-checklist.md`
- `docs/boss-alert-demo.md`

## Next Iteration Ideas
- Add a small local UI indicator.
- Add quick reset command.
- Add custom follow-up coding task templates.
