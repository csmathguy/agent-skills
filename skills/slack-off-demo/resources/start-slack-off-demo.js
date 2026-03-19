#!/usr/bin/env node

import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getArg(args, name) {
  const index = args.indexOf(name);
  if (index === -1 || index + 1 >= args.length) {
    return undefined;
  }
  return args[index + 1];
}

function hasFlag(args, name) {
  return args.includes(name);
}

function splitLines(chunk) {
  return chunk
    .toString("utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeActionSpeech(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function loadSkillDebugMode(workspaceRoot, skillName) {
  const statePath = path.resolve(workspaceRoot, ".agent-library", "state.json");

  try {
    const raw = await fs.readFile(statePath, "utf8");
    const parsed = JSON.parse(raw);
    return Boolean(
      parsed?.skillSettings?.[skillName]?.debug
      ?? parsed?.installed?.[skillName]?.debug
      ?? false
    );
  } catch {
    return false;
  }
}

function getMatchedActionKeyword(text, actionKeywords) {
  if (!text || actionKeywords.length === 0) {
    return undefined;
  }

  const normalized = normalizeActionSpeech(text);

  if (!normalized) {
    return undefined;
  }

  if (actionKeywords.includes(normalized)) {
    return normalized;
  }

  const tokens = normalized.split(" ").filter(Boolean);
  if (tokens.length < 2) {
    return undefined;
  }

  const lastToken = tokens[tokens.length - 1];
  const leadingTokens = tokens.slice(0, -1);
  if (actionKeywords.includes(lastToken) && leadingTokens.every((token) => token === "hey")) {
    return lastToken;
  }

  return undefined;
}

function openUrl(url) {
  if (process.platform === "win32") {
    const child = spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" });
    child.unref();
    return;
  }

  if (process.platform === "darwin") {
    const child = spawn("open", [url], { detached: true, stdio: "ignore" });
    child.unref();
    return;
  }

  const child = spawn("xdg-open", [url], { detached: true, stdio: "ignore" });
  child.unref();
}

function runPowerShell(script) {
  return new Promise((resolve) => {
    const child = spawn("powershell", ["-NoProfile", "-Command", script], { stdio: "ignore" });
    child.on("error", () => resolve(false));
    child.on("exit", (code) => resolve(code === 0));
  });
}

function runPowerShellDetached(script) {
  const child = spawn("powershell", ["-NoProfile", "-Command", script], { detached: true, stdio: "ignore" });
  child.unref();
}

function runPowerShellWithOutput(script) {
  return new Promise((resolve) => {
    const child = spawn("powershell", ["-NoProfile", "-Command", script], {
      stdio: ["ignore", "pipe", "pipe"]
    });

    let stdout = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });

    child.on("error", () => resolve(undefined));
    child.on("exit", () => {
      resolve(stdout.trim() || undefined);
    });
  });
}

function tryOpenInCode(filePath) {
  const child = spawn("code", ["-r", filePath], { detached: true, stdio: "ignore" });
  child.on("error", () => {
    openUrl(filePath);
  });
  child.unref();
}

const args = process.argv.slice(2);
const workspaceRoot = process.cwd();
const skillName = "slack-off-demo";
const unsupportedFlags = ["--typed-listener", "--allow-typed-fallback"];
const requestedUnsupportedFlags = unsupportedFlags.filter((flag) => hasFlag(args, flag));
if (requestedUnsupportedFlags.length > 0) {
  console.error(`Unsupported option(s): ${requestedUnsupportedFlags.join(", ")}. This demo now supports voice activation only.`);
  process.exit(1);
}
const defaultVideoUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const videoUrlArg = getArg(args, "--video");
const videoFileArg = getArg(args, "--video-file");
const debugMode = hasFlag(args, "--debug")
  ? true
  : hasFlag(args, "--no-debug")
    ? false
    : await loadSkillDebugMode(workspaceRoot, skillName);
const openEditor = !hasFlag(args, "--no-code");
const openVideoOnStart = !hasFlag(args, "--no-video-open");
const openBreakPageOnStart = hasFlag(args, "--open-break-page");
const disableActionWordListener = hasFlag(args, "--no-action-word");
const actionWord = disableActionWordListener ? undefined : (getArg(args, "--action-word") || "mickey");
const actionWordNormalized = actionWord ? actionWord.trim().toLowerCase() : undefined;
const actionAliasesArg = getArg(args, "--action-aliases");
const actionAliases = actionAliasesArg
  ? actionAliasesArg
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
  : [];
if (actionWordNormalized === "mickey") {
  actionAliases.push("nikki");
  actionAliases.push("nicky");
  actionAliases.push("miki");
  actionAliases.push("micki");
  actionAliases.push("mickie");
  actionAliases.push("mikey");
  actionAliases.push("micky");
}
const actionKeywords = actionWordNormalized
  ? Array.from(new Set([actionWordNormalized, ...actionAliases]))
  : [];
const actionPhrases = actionWordNormalized
  ? Array.from(new Set([
    ...actionKeywords,
    ...actionKeywords.map((keyword) => `hey ${keyword}`)
  ]))
  : [];
const exactActionPhrases = new Set(
  actionWordNormalized
    ? [actionWordNormalized, `hey ${actionWordNormalized}`]
    : []
);
const listenerWarmupMs = Number.parseInt(getArg(args, "--listener-warmup-ms") || "300", 10);
const micArmMs = Number.parseInt(getArg(args, "--mic-arm-ms") || "1200", 10);
const micConfidence = Number.parseFloat(getArg(args, "--mic-confidence") || "0.25");
const micLogAll = hasFlag(args, "--mic-log-all");
const micInitialSilenceMs = Number.parseInt(getArg(args, "--mic-initial-silence-ms") || "9000", 10);
const micBabbleTimeoutMs = Number.parseInt(getArg(args, "--mic-babble-timeout-ms") || "9000", 10);
const micEndSilenceMs = Number.parseInt(getArg(args, "--mic-end-silence-ms") || "180", 10);
const listenerReadyTimeoutMs = Number.parseInt(getArg(args, "--listener-ready-timeout-ms") || "7000", 10);
const postListenerReadyDelayMs = Number.parseInt(getArg(args, "--post-listener-ready-delay-ms") || "150", 10);
const micStartupRetryLimit = Number.parseInt(getArg(args, "--mic-startup-retries") || "3", 10);
const closeVideoOnAction = !hasFlag(args, "--no-close-video");
const videoWindowTitle = getArg(args, "--video-window-title") || "YouTube";
const browserPreference = (getArg(args, "--browser") || (process.platform === "win32" ? "chrome" : "default")).toLowerCase();
const preferManagedBrowser = process.platform === "win32" && ["edge", "chrome"].includes(browserPreference);
const managedBrowserProcess = browserPreference === "chrome" ? "chrome" : "msedge";
const managedBrowserExe = `${managedBrowserProcess}.exe`;
const focusChecklist = path.join(__dirname, "focus-checklist.md");
const workspaceLogDir = path.resolve(workspaceRoot, ".agent-library", "slack-off-demo");
const managedBrowserProfileDir = path.join(workspaceLogDir, `${managedBrowserProcess}-profile`);
const eventLog = path.join(workspaceLogDir, "events.log");
const statusLog = path.join(workspaceLogDir, "status.json");
let focusSwitchInProgress = false;
let voiceListenerTriggered = false;
let videoProcessId;
let resolvedVideoTarget;
let resolvedVideoSource;
let listenerReadyResolved = false;
let resolveListenerReady;
let listenerReadyPromise = Promise.resolve(false);
let micStartupRetryCount = 0;
const perf = {
  processStartedAt: Date.now(),
  listenerReadyAt: null,
  videoOpenRequestedAt: null,
  firstMicHeardAt: null,
  triggerDetectedAt: null,
  returnToFocusStartedAt: null,
  videoCloseCompletedAt: null,
  focusActivatedAt: null
};
let listenerState = {
  mode: "disabled",
  actionWord: actionWordNormalized || null,
  active: false,
  ready: false,
  source: null,
  lastEvent: "startup",
  lastUpdated: new Date().toISOString(),
  error: null
};

function sinceProcessStartMs() {
  return Date.now() - perf.processStartedAt;
}

function deltaMs(start, end = Date.now()) {
  if (start === null || start === undefined) {
    return null;
  }
  return end - start;
}

function logDebug(message) {
  if (debugMode) {
    console.log(message);
  }
}

function getRequiredMicConfidence(heardText, matchedKeyword, baseConfidence) {
  const normalizedBaseConfidence = Number.isFinite(baseConfidence)
    ? Math.min(1, Math.max(0, baseConfidence))
    : 0.78;

  if (!matchedKeyword || !actionWordNormalized) {
    return normalizedBaseConfidence;
  }

  const normalizedHeardText = normalizeActionSpeech(heardText);
  if (matchedKeyword === actionWordNormalized && exactActionPhrases.has(normalizedHeardText)) {
    return normalizedBaseConfidence;
  }

  return Math.max(normalizedBaseConfidence, 0.75);
}

function resetListenerReadyPromise() {
  listenerReadyResolved = false;
  listenerReadyPromise = new Promise((resolve) => {
    resolveListenerReady = resolve;
  });
}

function markListenerReady(source) {
  if (listenerReadyResolved) {
    return;
  }
  listenerReadyResolved = true;
  if (resolveListenerReady) {
    resolveListenerReady(true);
  }
  perf.listenerReadyAt = Date.now();
  const readyMs = sinceProcessStartMs();
  if (debugMode) {
    console.log(`Listener readiness confirmed from ${source}. You can say the trigger now.`);
    console.log(`Timing: listener ready at ${readyMs}ms after process start.`);
  }
}

async function waitForListenerReady() {
  if (!actionWordNormalized) {
    return true;
  }

  const timeoutMs = Number.isFinite(listenerReadyTimeoutMs) ? Math.max(0, listenerReadyTimeoutMs) : 7000;
  if (timeoutMs === 0) {
    return listenerReadyPromise;
  }

  return Promise.race([
    listenerReadyPromise,
    sleep(timeoutMs).then(() => false)
  ]);
}

await fs.mkdir(workspaceLogDir, { recursive: true });
await fs.mkdir(managedBrowserProfileDir, { recursive: true });

if (videoFileArg) {
  const resolvedVideoFilePath = path.resolve(process.cwd(), videoFileArg);
  try {
    await fs.access(resolvedVideoFilePath);
  } catch {
    console.error(`Video file not found: ${resolvedVideoFilePath}`);
    process.exit(1);
  }
  resolvedVideoTarget = pathToFileURL(resolvedVideoFilePath).href;
  resolvedVideoSource = `file:${resolvedVideoFilePath}`;
} else {
  resolvedVideoTarget = videoUrlArg || defaultVideoUrl;
  resolvedVideoSource = resolvedVideoTarget;
}

function killProcessTree(pid) {
  return new Promise((resolve) => {
    const child = spawn("cmd", ["/c", "taskkill", "/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
    child.on("error", () => resolve(false));
    child.on("exit", (code) => resolve(code === 0));
  });
}

async function closeManagedBrowserProfileWindows() {
  if (process.platform !== "win32" || !preferManagedBrowser) {
    return false;
  }

  const escapedProfileDir = managedBrowserProfileDir.replace(/'/g, "''");
  const script = [
    `$targets = Get-CimInstance Win32_Process | Where-Object { $_.Name -eq '${managedBrowserExe}' -and $_.CommandLine -like '*--user-data-dir*${escapedProfileDir}*' }`,
    "$stopped = $false",
    "foreach ($target in $targets) {",
    "  Stop-Process -Id $target.ProcessId -Force -ErrorAction SilentlyContinue",
    "  $stopped = $true",
    "}",
    "if ($stopped) { exit 0 }",
    "exit 1"
  ].join("; ");

  return runPowerShell(script);
}

async function writeListenerState(patch) {
  listenerState = {
    ...listenerState,
    ...patch,
    lastUpdated: new Date().toISOString()
  };

  if (!debugMode) {
    return;
  }

  await fs.writeFile(statusLog, `${JSON.stringify(listenerState, null, 2)}\n`, "utf8");
}

async function appendEvent(action, source) {
  if (!debugMode) {
    return;
  }

  const event = {
    timestamp: new Date().toISOString(),
    action,
    source,
    openEditor,
    actionWord: actionWordNormalized || null,
    closeVideoOnAction
  };
  await fs.appendFile(eventLog, `${JSON.stringify(event)}\n`, "utf8");
}

async function appendMicHeardEvent(text, confidence, matched, reason) {
  if (!debugMode) {
    return;
  }

  const event = {
    timestamp: new Date().toISOString(),
    action: "mic-heard",
    text,
    confidence,
    matched,
    reason
  };
  await fs.appendFile(eventLog, `${JSON.stringify(event)}\n`, "utf8");
}

async function closeVideoAndFocusCode() {
  if (process.platform !== "win32") {
    return false;
  }

  let closedVideo = false;

  // Activate VS Code immediately so it's ready the moment Chrome disappears
  const focusScript = "$wshell = New-Object -ComObject WScript.Shell; $null = $wshell.AppActivate('Visual Studio Code')";
  runPowerShellDetached(focusScript);
  perf.focusActivatedAt = Date.now();

  if (videoProcessId) {
    closedVideo = await killProcessTree(videoProcessId);
  }

  if (!closedVideo) {
    closedVideo = await closeManagedBrowserProfileWindows();
  }

  if (!closedVideo) {
    const escapedTitle = videoWindowTitle.replace(/'/g, "''");
    const processFilter = preferManagedBrowser ? `$_.ProcessName -eq '${managedBrowserProcess}' -and ` : "";
    const script = [
      `$target = Get-Process | Where-Object { ${processFilter}$_.MainWindowTitle -like '*${escapedTitle}*' } | Select-Object -First 1`,
      "if ($target) { $null = $target.CloseMainWindow(); Start-Sleep -Milliseconds 350; exit 0 }",
      "exit 1"
    ].join("; ");
    closedVideo = await runPowerShell(script);
  }

  return closedVideo;
}

async function returnToFocus(source) {
  if (focusSwitchInProgress) {
    return;
  }

  focusSwitchInProgress = true;
  try {
    perf.returnToFocusStartedAt = Date.now();
    await appendEvent("return-to-focus", source);
    await writeListenerState({
      lastEvent: "detected",
      source,
      active: true,
      ready: true,
      error: null
    });

    if (closeVideoOnAction) {
      const closeStart = Date.now();
      await closeVideoAndFocusCode();
      perf.videoCloseCompletedAt = Date.now();
      logDebug(`Timing: video close+focus completed in ${Date.now() - closeStart}ms.`);
    }

    if (openEditor) {
      tryOpenInCode(focusChecklist);
    }

    const summary = {
      listenerReadyMs: deltaMs(perf.processStartedAt, perf.listenerReadyAt),
      videoOpenAfterReadyMs: deltaMs(perf.listenerReadyAt, perf.videoOpenRequestedAt),
      firstHeardAfterVideoMs: deltaMs(perf.videoOpenRequestedAt, perf.firstMicHeardAt),
      detectAfterVideoMs: deltaMs(perf.videoOpenRequestedAt, perf.triggerDetectedAt),
      detectAfterReadyMs: deltaMs(perf.listenerReadyAt, perf.triggerDetectedAt),
      returnToFocusDurationMs: deltaMs(perf.returnToFocusStartedAt, perf.focusActivatedAt)
    };
    logDebug(`Timing summary: ${JSON.stringify(summary)}`);
    if (debugMode) {
      await fs.appendFile(eventLog, `${JSON.stringify({
        timestamp: new Date().toISOString(),
        action: "timing-summary",
        ...summary
      })}\n`, "utf8");
    }
  } finally {
    focusSwitchInProgress = false;
  }
}

async function openVideoForSession() {
  if (process.platform !== "win32" || !preferManagedBrowser) {
    openUrl(resolvedVideoTarget);
    return;
  }

  const escapedUrl = resolvedVideoTarget.replace(/'/g, "''");
  const escapedProfileDir = managedBrowserProfileDir.replace(/'/g, "''");
  const browserCommand = browserPreference === "chrome" ? "chrome" : "msedge";
  const browserCandidates = browserPreference === "chrome"
    ? [
      "Join-Path $env:ProgramFiles 'Google\\Chrome\\Application\\chrome.exe'",
      "Join-Path ${env:ProgramFiles(x86)} 'Google\\Chrome\\Application\\chrome.exe'"
    ]
    : [
      "Join-Path $env:ProgramFiles 'Microsoft\\Edge\\Application\\msedge.exe'",
      "Join-Path ${env:ProgramFiles(x86)} 'Microsoft\\Edge\\Application\\msedge.exe'"
    ];

  const script = [
    `$browserPath = (Get-Command ${browserCommand} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1)`,
    "if (-not $browserPath) {",
    `  $browserCandidates = @(${browserCandidates.join(", ")})`,
    "  $browserPath = $browserCandidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1",
    "}",
    "if ($browserPath) {",
    `  $p = Start-Process -FilePath $browserPath -ArgumentList '--new-window', '--user-data-dir=${escapedProfileDir}', '${escapedUrl}' -PassThru`,
    "  Write-Output $p.Id",
    "}"
  ].join("; ");

  const result = await runPowerShellWithOutput(script);
  const maybePid = Number.parseInt(result || "", 10);
  if (Number.isInteger(maybePid) && maybePid > 0) {
    videoProcessId = maybePid;
    return;
  }

  if (browserPreference === "edge") {
    openUrl(`microsoft-edge:${resolvedVideoTarget}`);
    return;
  }

  openUrl(resolvedVideoTarget);
}

async function openBreakModePage(url) {
  if (process.platform !== "win32" || !preferManagedBrowser) {
    openUrl(url);
    return;
  }

  const escapedUrl = url.replace(/'/g, "''");
  const escapedProfileDir = managedBrowserProfileDir.replace(/'/g, "''");
  const browserCommand = browserPreference === "chrome" ? "chrome" : "msedge";
  const browserCandidates = browserPreference === "chrome"
    ? [
      "Join-Path $env:ProgramFiles 'Google\\Chrome\\Application\\chrome.exe'",
      "Join-Path ${env:ProgramFiles(x86)} 'Google\\Chrome\\Application\\chrome.exe'"
    ]
    : [
      "Join-Path $env:ProgramFiles 'Microsoft\\Edge\\Application\\msedge.exe'",
      "Join-Path ${env:ProgramFiles(x86)} 'Microsoft\\Edge\\Application\\msedge.exe'"
    ];

  const script = [
    `$browserPath = (Get-Command ${browserCommand} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1)`,
    "if (-not $browserPath) {",
    `  $browserCandidates = @(${browserCandidates.join(", ")})`,
    "  $browserPath = $browserCandidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1",
    "}",
    "if ($browserPath) {",
    `  Start-Process -FilePath $browserPath -ArgumentList '--new-window', '--user-data-dir=${escapedProfileDir}', '${escapedUrl}' | Out-Null`,
    "  Write-Output 'OPENED'",
    "}"
  ].join("; ");

  const result = await runPowerShellWithOutput(script);
  if (result === "OPENED") {
    return;
  }

  if (browserPreference === "edge") {
    openUrl(`microsoft-edge:${url}`);
    return;
  }

  openUrl(url);
}

function startMicrophoneActionWordListener() {
  if (!actionWordNormalized || process.platform !== "win32") {
    return false;
  }

  let microphoneBecameReady = false;
  const escapedActionPhrases = actionPhrases.map((phrase) => phrase.replace(/'/g, "''"));
  const escapedActionPhrasesScript = escapedActionPhrases.map((phrase) => `'${phrase}'`).join(", ");
  const normalizedMicArmMs = Number.isFinite(micArmMs) ? Math.max(0, micArmMs) : 0;
  const normalizedMicConfidence = Number.isFinite(micConfidence) ? Math.min(1, Math.max(0, micConfidence)) : 0.78;
  const normalizedInitialSilenceMs = Number.isFinite(micInitialSilenceMs) ? Math.max(250, micInitialSilenceMs) : 7000;
  const normalizedBabbleTimeoutMs = Number.isFinite(micBabbleTimeoutMs) ? Math.max(250, micBabbleTimeoutMs) : 7000;
  const normalizedEndSilenceMs = Number.isFinite(micEndSilenceMs) ? Math.max(50, micEndSilenceMs) : 200;
  const micArmedAt = Date.now() + normalizedMicArmMs;
  const script = [
    "$ErrorActionPreference = 'Stop'",
    "Add-Type -AssemblyName System.Speech",
    `$phrases = @(${escapedActionPhrasesScript})`,
    "$engine = New-Object System.Speech.Recognition.SpeechRecognitionEngine",
    "$choices = New-Object System.Speech.Recognition.Choices",
    "foreach ($phrase in $phrases) { $choices.Add($phrase) }",
    "$builder = New-Object System.Speech.Recognition.GrammarBuilder",
    "$builder.Append($choices)",
    "$grammar = New-Object System.Speech.Recognition.Grammar($builder)",
    "$engine.LoadGrammar($grammar)",
    `$engine.InitialSilenceTimeout = [TimeSpan]::FromMilliseconds(${normalizedInitialSilenceMs})`,
    `$engine.BabbleTimeout = [TimeSpan]::FromMilliseconds(${normalizedBabbleTimeoutMs})`,
    `$engine.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(${normalizedEndSilenceMs})`,
    "$engine.SetInputToDefaultAudioDevice()",
    "Write-Output 'LISTENING'",
    "while ($true) {",
    "  $result = $engine.Recognize()",
    "  if ($result -and $result.Text) {",
    "    $heard = $result.Text.ToLower()",
    "    $confidence = [Math]::Round($result.Confidence, 3)",
    "    Write-Output (\"HEARD|{0}|{1}\" -f $heard, $confidence)",
    "  }",
    "}",
    "$engine.Dispose()"
  ].join("; ");

  const child = spawn("powershell", ["-NoProfile", "-Command", script], {
    stdio: ["ignore", "pipe", "pipe"]
  });

  function retryOrDegradeMicrophone(reason) {
    const maxRetries = Number.isFinite(micStartupRetryLimit) ? Math.max(0, micStartupRetryLimit) : 3;

    if (voiceListenerTriggered || focusSwitchInProgress) {
      return;
    }

    if (micStartupRetryCount < maxRetries) {
      micStartupRetryCount += 1;
      console.log(`Microphone listener unavailable. Retrying (${micStartupRetryCount}/${maxRetries})...`);
      writeListenerState({
        mode: "microphone",
        active: true,
        ready: false,
        source: "microphone",
        lastEvent: "retrying",
        error: reason
      }).catch(() => undefined);
      setTimeout(() => {
        if (!voiceListenerTriggered && !focusSwitchInProgress) {
          startMicrophoneActionWordListener();
        }
      }, 500);
      return;
    }

    writeListenerState({
      mode: "microphone",
      active: false,
      ready: false,
      source: "microphone",
      lastEvent: "unavailable",
      error: reason
    }).catch(() => undefined);

    console.log("Microphone listener failed to start. Voice activation is unavailable; use the browser button to return to focus.");
  }

  writeListenerState({
    mode: "microphone",
    active: true,
    ready: false,
    source: "microphone",
    lastEvent: "starting",
    error: null
  }).catch(() => undefined);

  child.stdout.on("data", async (chunk) => {
    for (const line of splitLines(chunk)) {
      if (line.startsWith("HEARD|")) {
        if (!perf.firstMicHeardAt) {
          perf.firstMicHeardAt = Date.now();
          logDebug(`Timing: first mic recognition at ${sinceProcessStartMs()}ms after process start.`);
        }
        const parts = line.split("|");
        const heardText = (parts[1] || "").trim();
        const heardConfidence = Number.parseFloat(parts[2] || "0");
        const matchedKeyword = getMatchedActionKeyword(heardText, actionKeywords);
        const matched = Boolean(matchedKeyword);
        const now = Date.now();
        const confidence = Number.isFinite(heardConfidence) ? heardConfidence : null;
        if (debugMode && (micLogAll || matched)) {
          console.log(`Mic heard: \"${heardText}\" (confidence ${Number.isFinite(heardConfidence) ? heardConfidence.toFixed(3) : "n/a"})`);
        }
        await appendMicHeardEvent(
          heardText,
          confidence,
          matched,
          matched ? "candidate" : "non-trigger"
        );

        if (matched && !voiceListenerTriggered) {
          if (now < micArmedAt) {
            logDebug("Microphone match ignored during arm period.");
            await appendMicHeardEvent(heardText, confidence, false, "arm-period");
            await writeListenerState({
              mode: "microphone",
              active: true,
              ready: true,
              source: "microphone",
              lastEvent: "ignored-early",
              error: null
            });
            continue;
          }

          const requiredMicConfidence = getRequiredMicConfidence(
            heardText,
            matchedKeyword,
            normalizedMicConfidence
          );

          if (confidence !== null && confidence < requiredMicConfidence) {
            logDebug("Microphone match ignored due to low confidence.");
            await appendMicHeardEvent(heardText, confidence, false, "low-confidence");
            await writeListenerState({
              mode: "microphone",
              active: true,
              ready: true,
              source: "microphone",
              lastEvent: "ignored-confidence",
              error: null
            });
            continue;
          }

          voiceListenerTriggered = true;
          perf.triggerDetectedAt = Date.now();
          console.log(`Action keyword \"${matchedKeyword}\" detected on microphone. Switching to focus mode...`);
          logDebug(`Timing: trigger detected at ${sinceProcessStartMs()}ms after process start.`);
          await returnToFocus("microphone-action-word");
          child.kill();
          continue;
        }
      } else if (line === "LISTENING") {
        console.log(`Microphone listener is active for action word \"${actionWordNormalized}\".`);
        microphoneBecameReady = true;
        micStartupRetryCount = 0;
        markListenerReady("microphone");
        await writeListenerState({
          mode: "microphone",
          active: true,
          ready: true,
          source: "microphone",
          lastEvent: "listening",
          error: null
        });
      }
    }
  });

  child.stderr.on("data", (chunk) => {
    for (const line of splitLines(chunk)) {
      logDebug(`Microphone listener info: ${line}`);
      writeListenerState({
        mode: "microphone",
        active: true,
        ready: false,
        source: "microphone",
        lastEvent: "stderr",
        error: line
      }).catch(() => undefined);
    }
  });

  child.on("error", () => {
    if (microphoneBecameReady) {
      logDebug("Microphone listener failed after startup. Restarting microphone listener.");
      writeListenerState({
        mode: "microphone",
        active: true,
        ready: false,
        source: "microphone",
        lastEvent: "restarting",
        error: "Microphone listener process failed after startup"
      }).catch(() => undefined);
      setTimeout(() => {
        if (!voiceListenerTriggered && !focusSwitchInProgress) {
          startMicrophoneActionWordListener();
        }
      }, 250);
      return;
    }

    retryOrDegradeMicrophone("Microphone listener process failed to start");
  });

  child.on("exit", (code) => {
    if (!voiceListenerTriggered && code !== 0) {
      if (microphoneBecameReady) {
        logDebug(`Microphone listener exited unexpectedly with code ${code}. Restarting microphone listener.`);
        writeListenerState({
          mode: "microphone",
          active: true,
          ready: false,
          source: "microphone",
          lastEvent: "restarting",
          error: `Microphone listener exited with code ${code}`
        }).catch(() => undefined);
        setTimeout(() => {
          if (!voiceListenerTriggered && !focusSwitchInProgress) {
            startMicrophoneActionWordListener();
          }
        }, 250);
        return;
      }

      retryOrDegradeMicrophone(`Microphone listener exited with code ${code}`);
    }
  });

  return true;
}

function startActionWordListener() {
  if (!actionWordNormalized) {
    resetListenerReadyPromise();
    markListenerReady("disabled");
    writeListenerState({
      mode: "disabled",
      active: false,
      ready: false,
      source: null,
      lastEvent: "disabled",
      error: null
    }).catch(() => undefined);
    return;
  }

  resetListenerReadyPromise();

  if (startMicrophoneActionWordListener()) {
    console.log("Listening for action word on microphone. Speak clearly near your default input device.");
    return;
  }

  markListenerReady("unavailable");
  writeListenerState({
    mode: "microphone",
    active: false,
    ready: false,
    source: "microphone",
    lastEvent: "unavailable",
    error: "Microphone listener is only available on Windows"
  }).catch(() => undefined);
  console.log("Microphone listener is unavailable on this platform. Use the browser button to return to focus.");
}

const server = http.createServer(async (req, res) => {
  if (req.url === "/status" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(listenerState));
    return;
  }

  if (req.url === "/return-to-focus" && req.method === "POST") {
    await returnToFocus("browser-button");

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Slack Off Demo</title>
  <style>
    body { font-family: Georgia, serif; margin: 0; background: linear-gradient(135deg, #f4e7d3, #d9efe8); color: #1b1b1b; }
    .wrap { max-width: 900px; margin: 48px auto; padding: 32px; background: rgba(255,255,255,0.82); border-radius: 24px; box-shadow: 0 20px 60px rgba(0,0,0,0.12); }
    h1 { margin-top: 0; font-size: 3rem; }
    p { font-size: 1.1rem; line-height: 1.6; }
    .actions { margin-top: 24px; display: flex; gap: 12px; flex-wrap: wrap; }
    button, a { padding: 12px 18px; border-radius: 999px; border: none; cursor: pointer; font-size: 1rem; text-decoration: none; }
    button { background: #13315c; color: #fff; }
    a { background: #ffd166; color: #222; }
    .note { margin-top: 24px; font-size: 0.95rem; opacity: 0.85; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Break Mode</h1>
    <p>This is a transparent demo page. It is intentionally playful and visible.</p>
    <p><a href="${resolvedVideoTarget}" target="_blank" rel="noreferrer">Open the video</a></p>
    <div class="actions">
      <button id="focus">Return to focus mode</button>
    </div>
    <p class="note">This demo does not hide activity or fake work. Any action-word listener is opt-in and visible in the terminal.</p>
    <div id="status"></div>
  </div>
  <script>
    const status = document.getElementById('status');
    document.getElementById('focus').addEventListener('click', async () => {
      status.textContent = 'Switching back to focus mode...';
      await fetch('/return-to-focus', { method: 'POST' });
      document.body.innerHTML = '<div class="wrap"><h1>Focus Mode</h1><p>Focus checklist opened. Return to your real task.</p></div>';
    });
  </script>
</body>
</html>`;

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
});

server.listen(0, "127.0.0.1", async () => {
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}`;
  const statusUrl = `${url}/status`;
  if (openBreakPageOnStart || debugMode) {
    console.log(`Slack Off Demo running at ${url}`);
  } else {
    console.log("Slack Off Demo controller started.");
  }
  console.log(`Video target: ${resolvedVideoSource}`);
  if (debugMode) {
    console.log(`Event log: ${eventLog}`);
    console.log(`Listener status: ${statusLog}`);
    console.log(`Listener status URL: ${statusUrl}`);
    console.log("Debug mode: enabled");
  }
  if (actionWordNormalized) {
    console.log(`Action word: ${actionWordNormalized}`);
    console.log("Listener mode: microphone");
    if (debugMode) {
      console.log(`Accepted phrases: ${actionPhrases.join(", ")}`);
    }
    if (debugMode) {
      console.log(`Listener warmup: ${Number.isFinite(listenerWarmupMs) ? listenerWarmupMs : 0}ms`);
      console.log(`Microphone arm delay: ${Number.isFinite(micArmMs) ? Math.max(0, micArmMs) : 0}ms`);
      console.log(`Microphone confidence threshold: ${Number.isFinite(micConfidence) ? Math.min(1, Math.max(0, micConfidence)).toFixed(2) : "0.78"}`);
      console.log(`Microphone initial silence timeout: ${Number.isFinite(micInitialSilenceMs) ? Math.max(250, micInitialSilenceMs) : 7000}ms`);
      console.log(`Microphone babble timeout: ${Number.isFinite(micBabbleTimeoutMs) ? Math.max(250, micBabbleTimeoutMs) : 7000}ms`);
      console.log(`Microphone end silence timeout: ${Number.isFinite(micEndSilenceMs) ? Math.max(50, micEndSilenceMs) : 200}ms`);
      console.log(`Microphone hear logging: ${micLogAll ? "all recognitions" : "trigger candidates only"}`);
      console.log(`Listener ready timeout: ${Number.isFinite(listenerReadyTimeoutMs) ? Math.max(0, listenerReadyTimeoutMs) : 7000}ms`);
    }
    if (debugMode) {
      console.log(`Video window title match: ${videoWindowTitle}`);
    }
  }
  console.log(`Video browser: ${preferManagedBrowser ? browserPreference : "default"}`);
  startActionWordListener();
  if (actionWordNormalized) {
    const listenerBecameReady = await waitForListenerReady();
    if (!listenerBecameReady) {
      logDebug("Listener ready wait timed out. Continuing startup anyway.");
    }
    if (Number.isFinite(listenerWarmupMs) && listenerWarmupMs > 0) {
      await sleep(listenerWarmupMs);
    }
    if (Number.isFinite(postListenerReadyDelayMs) && postListenerReadyDelayMs > 0) {
      await sleep(postListenerReadyDelayMs);
    }
  }
  if (openVideoOnStart) {
    perf.videoOpenRequestedAt = Date.now();
    openVideoForSession().catch(() => undefined);
    console.log("Video opened in browser.");
    logDebug(`Timing: video open requested at ${sinceProcessStartMs()}ms after process start.`);
  }
  if (openBreakPageOnStart) {
    console.log(`Break page launched in browser at ${url}`);
    openBreakModePage(url).catch(() => undefined);
  } else {
    logDebug("Break page launch skipped. Use --open-break-page to open it.");
  }
});
