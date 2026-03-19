# Boss Alert Demo

This is a playful, transparent local automation demo.

## Guardrails
- No stealth behavior.
- No surveillance.
- No microphone usage in the current implementation.
- User starts and stops the simulation explicitly.

## Simulation Mode
Run from the repo root:

```bash
node skills/boss-alert-demo/resources/simulate-focus-switch.js --trigger "Hi Mickey"
```

Then type the trigger phrase into the terminal.

On match, the demo will:
1. Log the event to `.agent-library/boss-alert-demo/events.log`
2. Open the visible checklist target
3. Exit cleanly

## Alternate Options
Custom checklist target:

```bash
node skills/boss-alert-demo/resources/simulate-focus-switch.js --trigger "Hi Mickey" --open ./skills/boss-alert-demo/resources/focus-checklist.md
```

Log only, no open action:

```bash
node skills/boss-alert-demo/resources/simulate-focus-switch.js --trigger "Hi Mickey" --no-open
```

## Demo Tip
Use this as an optional fun closer after the practical skills. Keep the framing obvious: it is a transparent automation toy, not a covert system.
