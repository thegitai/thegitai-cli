# What It Can Do

Also at [thegit.ai/docs/core-features/what-it-can-do](https://thegit.ai/docs/core-features/what-it-can-do)

TheGitAI is an AI coding agent that works through complete engineering tasks in
your terminal. It combines repository intelligence, local file and shell tools,
server-backed models, research tools, and a persistent terminal interface in one
session.

For the visual product tour, see the [complete features page](https://thegit.ai/features).

## Connect external tools

Add local or remote [MCP servers](mcp-servers.md) with `ai mcp add`.
The active model can use their tools during a task - for example, Context7 for
library documentation or Playwright for browser testing. `/mcp` shows connections
and available tools. Default mode asks before calls; Plan mode blocks them.

## Teach it your workflows

Write a [skill](skills.md): a folder with a `SKILL.md` that
describes a repeatable task, plus any reference files or scripts it needs.
TheGitAI uses a skill when a request matches it, or when you type `/<name>`.
`/skills` lists them and `/skills add` installs one from GitHub or a folder.

## Understand a repository

TheGitAI builds local context before it changes code. It can:

- Search the repository with fast literal and regex search to find relevant code.
- Search by exact text, regular expression, or natural-language meaning.
- Read related source, tests, configuration, and contributor instructions.
- Re-read changed files so later steps use the current repository state.

Structure-aware mapping supports JavaScript, TypeScript, TSX, Python, Go, Rust,
PHP, Java, C, C++, C#, Objective-C, HTML, CSS/SCSS, and Ruby. Files outside
those languages remain available through normal file reading, listing, and
search.

## Build, change, and review code

The agent can carry a request across multiple files and stages:

- Create files or replace their full contents.
- Apply precise text replacements and multi-part patches.
- Delete files inside the repository.
- Implement features, refactor modules, migrate APIs, scaffold projects, and
  update documentation.
- Inspect the final diff, commit it and open a pull request when you ask.

Repository writes use fresh-read and path-containment checks. After a successful
edit, bounded diagnostics can run against the new state.

## Work with Git and pull requests

TheGitAI reads history, diffs and blame to understand why code looks the way it does, creates branches, writes commits with clear messages, and pushes when you ask. With the GitHub CLI (`gh`) installed and signed in, it opens, updates and reviews pull requests. In Default mode each of these commands waits for your approval. In the desktop app, the **Changes** pane shows every changed file, and you can stage, unstage, discard or commit from it.

## Debug and verify with real tools

TheGitAI does not have to stop at suggesting a fix. With your approval, it can:

- Run your test suite, build, linter, formatter, or typechecker.
- Reproduce an error and inspect command output.
- Gather project diagnostics after an edit.
- Run focused shell commands or private temporary Node scripts.
- Start a local service, exercise it, inspect the result, and continue
  iterating.

Commands run in the repository environment on your machine. When a command
needs `sudo`, the password prompt is masked and handled locally.

## Work on several things at once

Independent read-only calls can run in parallel. A single model round may
execute up to six file reads, code searches, directory listings,
document reads, or web lookups concurrently. Results remain ordered, while
edits, commands, diagnostics, and job-control actions stay serial.

For multi-step tasks, the agent can publish a visible task list with pending,
active, and completed steps. While it is working, you can also queue one
follow-up message; it submits automatically when the current turn finishes and
can be recalled for editing or cancelled first.

See [Parallel Work & Task Progress](parallel-work-and-task-progress.md).

## Keep long-running processes alive

Dev servers, watchers, local APIs, and other persistent commands can run as
managed [background jobs](background-jobs.md). The session can
keep up to eight jobs running while the conversation continues.

The terminal shows live status and recent output. The agent can wait for new
output, react when a job exits, or stop it. You can inspect and manage the same
jobs through `/jobs`, and TheGitAI cleans up remaining processes when the
session ends.

## Work with documents, images, and the web

Not every engineering input is a source file:

- **Documents** - read PDF, XLSX, and DOCX files. Edit visible text in DOCX
  documents, including table content, with a reviewable replacement preview.
- **Images** - attach PNG, JPEG, GIF, or WebP images from the clipboard or by
  typing a file path. Vision-capable models can inspect screenshots, diagrams,
  UI states, and visual error output.
- **Web** - search the public web and fetch specific public URLs as clean
  Markdown with coverage and continuation details for large pages.

See [Documents, Images & Web](documents-images-and-web.md) for
supported formats, limits, and usage details.

## Use the browser you already have open

With the TheGitAI Chrome extension installed, the agent can also work in the
browser - standing up a resource through a cloud console, pulling data off a
site with no export button, or clicking through an internal dashboard where
the job is screens rather than files.

It uses your existing Chrome, signed in as you already are, so there is no
second browser and no separate login. That is the point of it: a headless
script can already load a page you just built, but it cannot work in a browser
that is already yours. Each session owns one tab group, your other tabs are
never read, and downloads pause until you accept them.

See [Browser Control](../browser-control/overview.md) for setup and the
full list of boundaries.

## Choose the model for the task

The model picker is a curated frontier coding shortlist spanning models from
OpenAI, Anthropic, Google, xAI, DeepSeek, Moonshot AI, Z.ai, MiniMax, and
Thinking Machines. Each
entry is selected for serious coding work, with complementary tradeoffs in speed,
depth, and cost.
Only one model is active at a time. You can switch it mid-session without
clearing your conversation, and you do not need to provide separate provider
API keys.

See [Models](models.md) for Auto and how to switch.

## Undo and restore agent changes

Assistant edits are recorded in a session edit journal, so you can undo an edit, a turn or a file, or restore a checkpoint. Ask for it in conversation. See [Undo and Restore](undo-and-restore.md).

## Save and resume the conversation

Sessions are stored locally and scoped to each repository. The 50 most recent
sessions per repo are kept, and `/resume` reopens one from inside the terminal.
The prompt-only history keeps the last 20 requests so frequently used prompts
can be recalled without restoring an entire conversation.

## Choose the operating mode

Use **Shift+Tab** to move between:

- **Default** - asks before applying file edits or running commands.
- **Bypass all permissions** - approves those actions for the rest of the session, without asking.
- **Plan** - stays read-only and uses inspection tools to investigate and plan.

The source-visible client keeps local machine capabilities inspectable. Local
repository tools run on your computer; relevant task context is sent to the
server-backed model, while provider credentials and private orchestration remain
on the server.

> [!TIP]
> Ask for the complete outcome: “trace the failing signup test, fix the underlying
> validation, run the focused suite, and update the docs.” The agent can manage
> the investigation, implementation, verification, and documentation as one task.
