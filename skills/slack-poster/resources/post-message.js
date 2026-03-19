#!/usr/bin/env node

// Posts a Slack message using SLACK_BOT_TOKEN.
// Defaults to dry-run unless --send is provided.

function printUsage() {
  console.log(`Usage:
  node post-message.js --channel <C12345> --message "Text" [--thread-ts <ts>] [--send]

Examples:
  node post-message.js --channel C0123456789 --message "Deploy complete"
  node post-message.js --channel C0123456789 --message "Investigating" --thread-ts 1711123.1234 --send

Notes:
  - Requires SLACK_BOT_TOKEN in your environment.
  - Runs in dry-run mode unless --send is included.
`);
}

function getArg(args, name) {
  const index = args.indexOf(name);
  if (index === -1 || index + 1 >= args.length) {
    return undefined;
  }

  return args[index + 1];
}

const args = process.argv.slice(2);

if (args.includes("--help") || args.includes("-h")) {
  printUsage();
  process.exit(0);
}

const token = process.env.SLACK_BOT_TOKEN;
const channel = getArg(args, "--channel");
const text = getArg(args, "--message");
const threadTs = getArg(args, "--thread-ts");
const shouldSend = args.includes("--send");

if (!channel || !text) {
  console.error("Missing required arguments: --channel and --message.");
  printUsage();
  process.exit(1);
}

const payload = {
  channel,
  text
};

if (threadTs) {
  payload.thread_ts = threadTs;
}

console.log("Prepared Slack payload:");
console.log(JSON.stringify(payload, null, 2));

if (!shouldSend) {
  console.log("Dry-run complete. Add --send to actually post.");
  process.exit(0);
}

if (!token) {
  console.error("Missing SLACK_BOT_TOKEN environment variable.");
  console.error("Set it before sending, for example in PowerShell:");
  console.error('  $env:SLACK_BOT_TOKEN = "xoxb-your-token"');
  process.exit(1);
}

const response = await fetch("https://slack.com/api/chat.postMessage", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  },
  body: JSON.stringify(payload)
});

const result = await response.json();

if (!result.ok) {
  console.error(`Slack API error: ${result.error || "unknown_error"}`);
  process.exit(1);
}

console.log(`Message posted successfully to ${channel} at ts=${result.ts}`);
