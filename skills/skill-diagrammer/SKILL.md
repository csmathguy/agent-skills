---
name: skill-diagrammer
description: Generate Mermaid diagrams for skill workflows, dependency maps, and onboarding flows with optional presenter notes. Can also do deep code-walkthrough diagrams by reading resource files.
argument-hint: "[workflow|dependency|onboarding|code] [topic]"
user-invocable: true
disable-model-invocation: false
---

# Skill Diagrammer

Create visuals that explain how skills work — including deep code-level flowcharts derived from reading actual source files.

## Capabilities
- Workflow diagrams for a skill or process.
- Dependency diagrams from typed `requires` references.
- Onboarding flow diagrams for team rollout.
- Presenter notes that explain the diagram in plain language.
- **Code-walkthrough diagrams**: read every resource file in a skill's `resources/` folder and trace all execution paths, conditionals, and branches into a detailed flowchart.
- **Interactive HTML viewer**: write a self-contained HTML file and open it in the browser so the diagram can be panned, zoomed, and explored freely.

## Diagram Types

### Workflow
Return Mermaid flowchart showing user input, decision points, and outputs.

### Dependency
Return Mermaid graph showing skill to skill/prompt/agent edges.

### Onboarding
Return Mermaid flowchart for install, discover, invoke, and validate steps.

### Code (deep walkthrough)
Read the skill's SKILL.md **and** all files in `skills/<name>/resources/` (JS, TS, PS1, Python, etc.).
Trace every function, conditional branch, loop, subprocess spawn, and error path into a `flowchart TD` Mermaid diagram with labelled decision diamonds.

## Code-Aware Workflow
When the user asks to diagram a skill's code or says "walk through the code":
1. Read `skills/<name>/SKILL.md`.
2. Read every file in `skills/<name>/resources/` — JS, PS1, shell scripts, etc.
3. Identify: entry point → arg parsing → guards/early-exits → main branches → subprocess spawns → async waits → event loops → return-to-focus/cleanup paths.
4. Build a `flowchart TD` with:
   - Rounded-rect nodes `([...])` for start/end terminals.
   - Rectangle nodes `[...]` for actions/assignments.
   - Diamond nodes `{...}` for conditionals and decision points.
   - Edge labels for Yes/No, success/failure, platform checks.
5. Generate the interactive HTML viewer (see below) and open it.

## Color Coding Convention
When generating code-walkthrough diagrams, declare these `classDef` styles at the top of the `flowchart TD` block and tag every node with `:::className`:

```
classDef terminal fill:#1e3a5f,stroke:#60a5fa,color:#93c5fd
classDef action   fill:#1a3a2a,stroke:#4ade80,color:#86efac
classDef decision fill:#3b2f00,stroke:#fbbf24,color:#fde68a
classDef error    fill:#3b0a0a,stroke:#f87171,color:#fca5a5
classDef spawn    fill:#2d1f5e,stroke:#a78bfa,color:#c4b5fd
classDef output   fill:#0f2940,stroke:#38bdf8,color:#7dd3fc
```

Node type → class mapping:
- Start/end terminals `([...])` → `:::terminal` (blue)
- Normal actions/assignments `[...]` → `:::action` (green)
- Decision/conditional `{...}` → `:::decision` (amber)
- Error exits `([❌...])` → `:::error` (red)
- Subprocess/exec spawns (child_process, PowerShell, git) → `:::spawn` (purple)
- File writes, HTTP responses, clipboard, stdout → `:::output` (cyan)

Use `subgraph` blocks to group related steps into named phases (e.g., `subgraph SETUP["🔧 Setup"]`, `subgraph CORE["⚙️ Core Logic"]`, `subgraph DELIVER["📤 Output"]`).

## Interactive HTML Viewer Output
For every diagram, **in addition to** the fenced Mermaid code block:
1. Build a self-contained HTML file using the template at `skills/skill-diagrammer/resources/viewer.html.template`.
2. Insert the Mermaid definition into the `DIAGRAM_DEFINITION` placeholder.
3. Insert a human-readable title into `DIAGRAM_TITLE`.
4. Write the file to `.agent-library/diagrams/<skill-name>.html` (create folder if needed).
5. Open the file in the default browser: run `start <path>` on Windows, `open <path>` on macOS.

## Output Contract
For every request:
1. Ask two clarifying questions if scope is ambiguous.
2. Read code files when generating a code-walkthrough diagram.
3. Produce Mermaid in a fenced code block.
4. Write and open the interactive HTML viewer.
5. Provide a short narrator script for live demo delivery.
6. Suggest one simplification and one advanced extension.

## Safety
- Do not include confidential architecture details by default.
- Keep labels generic unless user explicitly provides safe names.
