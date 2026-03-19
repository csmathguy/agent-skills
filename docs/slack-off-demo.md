# Slack Off Demo

This is a transparent break-mode demo, not a covert hiding tool.

## What it does
1. Starts a local page.
2. Opens a playful video link by default.
3. Provides a visible `Return to focus mode` button.
4. Logs the event locally.
5. Optionally opens a focus checklist in VS Code.
6. Listens for action word `mickey` by default and can use microphone on Windows.

The default `mickey` trigger also accepts close phonetic variants for demo reliability, including `hey mickey`, `mikey`, `micky`, `miki`, `micki`, `mickie`, `nikki`, and `nicky`.

## Run it
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js
```

Default video source:
1. Uses YouTube Rickroll link by default.
2. Uses `--video-file` only when explicitly provided.

Default behavior on Windows:
1. Opens only the video in Chrome when available.
2. Starts action-word listener for `mickey` with built-in phonetic aliases for easier live demos.
3. Uses microphone listener only.
4. Retries microphone startup a few times before giving up; there is no typed fallback.
5. Applies a short listener warmup before opening video to reduce missed early triggers.
6. Exposes listener health at `/status` and writes state to `.agent-library/slack-off-demo/status.json` in debug mode.
7. Uses persistent browser profile at `.agent-library/slack-off-demo/chrome-profile` for Chrome demo sessions.
8. Keeps the local server URL out of normal startup logs unless `--open-break-page` or `--debug` is used.

Implementation detail on Windows:
1. The main launcher is Node.js.
2. It spawns short-lived PowerShell child processes for Windows-specific browser control and microphone recognition via `System.Speech`.
3. There is no separate checked-in `.ps1` file driving the demo.

Debug mode sources:
1. `--debug` forces debug logging on for the current run.
2. `--no-debug` forces debug logging off for the current run.
3. Without either flag, the script reads `.agent-library/state.json` and uses `skillSettings.slack-off-demo.debug` when present.

Example state file fragment:
```json
{
	"skillSettings": {
		"slack-off-demo": {
			"debug": true
		}
	}
}
```

Tune listener warmup delay (milliseconds):
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --listener-warmup-ms 1800
```

Pre-login to YouTube in the same demo profile:
```powershell
$profile = Resolve-Path .agent-library/slack-off-demo/chrome-profile
$chrome = (Get-Command chrome -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1)
Start-Process -FilePath $chrome -ArgumentList '--new-window', "--user-data-dir=$profile", 'https://accounts.google.com/ServiceLogin?service=youtube'
```

Note on ads:
1. Signing in helps keep session state, but YouTube ads may still appear unless the account has YouTube Premium.
2. For zero-ad reliability, use a local video file for demos.

Use a local video file instead of YouTube:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --video-file "video-library/rickroll.mp4"
```

Notes for local files:
1. The path is resolved from the current workspace folder.
2. The file must already exist.
3. Local files avoid ad interruptions and still close on action-word trigger.

Open the local break page as well:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --open-break-page
```

Custom video:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --video "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
```

Force Edge for the video window (Windows):
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --browser edge
```

Force Chrome for the video window (Windows):
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --browser chrome
```

Enable action-word listener (microphone on Windows by default):
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --action-word "back-to-work"
```

Disable action-word listener:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --no-action-word
```

Check listener health while running:
```bash
type .agent-library\slack-off-demo\status.json
```

This file is written only in debug mode.

Or in browser:
```bash
http://127.0.0.1:PORT/status
```

Force microphone listener explicitly:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --action-word "back-to-work" --mic-listener
```

Typed activation is not supported.

Tune how many times microphone startup is retried before giving up:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --mic-startup-retries 5
```

Action-word behavior on Windows:
1. Opens YouTube in a dedicated Edge or Chrome window (based on `--browser`) and tracks its process.
2. Closes that tracked video window/process tree on action-word trigger so audio stops.
3. Brings `Visual Studio Code` to the foreground.
4. Opens the focus checklist unless `--no-code` is set.

Use the default browser instead of Edge:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --browser default
```

Tune the window title match:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --action-word "back-to-work" --video-window-title "YouTube"
```

Disable auto-opening the video tab:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --no-video-open
```

Do not try to close the video window on action-word trigger:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --action-word "back-to-work" --no-close-video
```

Do not open VS Code on return:
```bash
node skills/slack-off-demo/resources/start-slack-off-demo.js --no-code
```

## Why this version
It preserves the playful demo idea without building a tool meant to conceal activity or fake work.
