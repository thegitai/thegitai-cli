# TheGitAI - AI coding agent

[TheGitAI](https://thegit.ai) is an AI coding agent with computer use on Linux,
macOS and Windows. It finishes the job: it changes your code, runs and tests it,
and can use your signed-in Chrome and the apps on your computer to check the
result. Every edit it makes can be undone without touching yours.

[![Getting started with TheGitAI Coding Agent](https://img.youtube.com/vi/yRRlzwhzquE/maxresdefault.jpg)](https://youtu.be/yRRlzwhzquE)

This package is the CLI. The same agent is also available as a
[TheGitAI desktop app](https://thegit.ai/desktop), with the same account and plan.

- **Scripted coding** - run one request from a shell script, cron, or CI with
  `ai -p`. Capture the final answer and check the exit status.
- **Your repository and shell** - literal, regex and natural-language code
  search, multi-file edits, shell commands, tests, builds and diagnostics, with
  up to six independent lookups running at once. For long command logs and
  search results, the CLI keeps a local copy in session scratch so the agent
  can inspect omitted lines without repeating the operation.
- **Your live stack** - up to eight dev servers, watchers and local APIs keep
  running in the background while it reproduces a bug and reads the logs.
- **Your signed-in Chrome** - with the TheGitAI Chrome extension it works in the
  browser you already have open, signed in as you, in its own tab group.
- **Computer use (Computer Control through vision)** - it opens, clicks and types
  just like you do, in the apps on your computer on Linux (Wayland and X11), macOS
  and Windows: in front of you, or, on Linux and macOS, on a screen of its own that
  you can pause and take over while you keep working. Set up computer use on
  [Linux](https://thegit.ai/docs/computer-control/set-up-on-linux),
  [macOS](https://thegit.ai/docs/computer-control/set-up-on-macos) or
  [Windows](https://thegit.ai/docs/computer-control/set-up-on-windows).
- **Skills** - teach it your team's workflows as `SKILL.md` folders. It uses one
  when a request calls for it, or when you type `/<name>`.
- **MCP servers** - connect local or remote MCP servers with `ai mcp add`.
- **Memory and project rules** - it remembers your corrections and preferences
  between sessions, in files on your computer, and follows your `AGENTS.md` on
  every request. You can pause memory for any project.
- **Git and pull requests** - it reads history and diffs, commits on a branch,
  and opens and reviews pull requests with the GitHub CLI.
- **Beyond source code** - reads PDF, Word and Excel files, edits Word
  documents, looks at screenshots, generates images, and searches and fetches
  the web.
- **Voice dictation** - run `/voice`, then hold Space and talk. Your words appear in the prompt as you speak, and nothing is sent until you press Enter.
- **Keyboard shortcuts** - open `/keybindings` to edit the keys for mode switching, image paste, background jobs, notifications, and dictation. Saved changes apply in the current session.
- **Holiday look** - from December 15 to 30 a new session opens on a small Christmas
  tree drawn as a commit graph, and on December 31 and January 1 the new year lands
  as a commit.
- **Steering and recovery** - send corrections while it works, switch between
  Default, Bypass all permissions and Plan modes, and undo an edit, a turn or a
  file, or restore a checkpoint.
- **Curated frontier models** - models from the leading US and Chinese AI labs,
  or Auto to pick one for each task. Switch mid-session without losing the
  conversation. No provider API keys to manage.

More: [TheGitAI documentation](https://thegit.ai/docs),
[AI models in TheGitAI](https://thegit.ai/models),
[full manual for AI tools](https://thegit.ai/llms-full.txt)

Demos: [Desktop app](https://youtu.be/hQ-K_VFlMrM),
[Browser Control](https://youtu.be/yFbGC5r9WbY),
[Computer use on Linux](https://youtu.be/2K3klt4DNYc)

## Install

```bash
npm i -g @thegitai/cli
```

Runs on macOS, Linux and Windows. You need
[Node.js 22 or newer](https://nodejs.org/en/download), which includes `npm`.
Node.js 24 is recommended.

This installs the `ai` command. If `ai` is already taken by another command on
your machine, `thegitai` starts the same CLI.

## Updates

`ai` checks for a newer release each time an interactive session starts, and offers to install it
for you. TheGitAI works best on the latest version, and an older CLI may not
work optimally. **Update now** is already selected, so Enter takes it - the CLI
installs the update and asks you to start `ai` again, so the whole session runs
one version - while ↑/↓ moves to **Skip** to go on with the version you have. Skipping lasts for that session
only; the next start asks again. Ctrl+C quits without installing anything.

## Usage

```text
ai                  sign in if needed, then start a session in the current repo
ai "<request>"      start a session with <request> as the first message
ai login            the same as `ai`; kept for muscle memory
ai whoami           show the signed-in account
ai --usage          show account usage and reset times
ai logout           sign out
ai --version        print the version and exit
```

Run `ai --help` for sessions, modes, keys, and chat commands.

The CLI shows a usage notice at 80% and 95% of your 5-hour, weekly, or monthly
allowance while work continues. Notices include when usage starts resetting in
your local time and a reminder to run `/usage`. When more than one allowance is
nearly used, the notice names only the most urgent one; `/usage` shows them
all. While the CLI stays open, the 80% notice rearms only
below 75% usage and the 95% notice only below 90%, so small fluctuations stay
quiet. Restarting the CLI can show a notice again. A nearly exhausted allowance
displays "over 99%". Live notices clear when a turn ends or is cancelled, and
remain in the transcript. Usage updates arrive when a turn starts and after
usage is saved during and at the end of the turn. An exhausted allowance still
shows `Usage limit reached`.

Plus and Pro include one free usage reset each billing month (Lite and Ultra
have none). `/usage reset`
clears your 5-hour and weekly limits so you can keep working; your monthly
allowance stays the same. Run it once to see what it does and again to confirm.
`/usage` shows whether this month's reset is still available.

A request your account cannot run right now, such as one for a model your plan
does not include or one sent after an allowance is used up, is refused before
it starts. The CLI shows why, with the reset time and, where an upgrade would
help, the plans above yours with their prices. On a free account that notice
also offers checkout: press **Enter** on the request it puts back to open it,
then press **Enter** again once you have paid to finish the task. The 80% and
95% notices name Plus and Pro, with 50% off your first payment if you have
never had Plus, Pro or Ultra. The refused request is put back in the input box, and it
is not saved to the session.

Interactive sessions use a terminal on stdin and stdout. Saved history stays
local to the repo. Continuing a session through the service requires the
TheGitAI account used for that session. Local sessions can also be listed while
signed out or offline.

Signing in opens your browser. The same screen also prints a URL you can open on
any other device and a box for an authorization code, so SSH and headless
machines need no separate command: open the URL wherever you have a browser,
choose "On another computer" on that page, and paste the code it shows.

CLI login tokens use a rolling 48-hour inactivity timeout. If one expires during
any server request, the CLI removes the expired credential and signs you in
again on the next run.

## Run from a script

Sign in once with `ai login` in a terminal. Run the command from the project
folder and pass the request as a quoted argument. For example:

```bash
ai -p "Summarize the last three commits" --yes > summary.md
ai --print "Run the tests and summarize any failures" --yes --model "GPT-6.2 Sol" --effort balanced
```

The final answer goes to stdout. Progress and errors go to stderr. A successful
turn exits with status 0. Invalid arguments, sign-in failures, turn errors,
and interruptions return a nonzero status. Without `--yes`, the run stops at
the first shell command, file edit, or other action that requires approval.
Use `--yes` with requests you trust to run unattended. Tasks that need an answer
from you require an interactive session.

One-shot runs are ephemeral. Redirect stdout and stderr to keep a record.
The CLI stops any background jobs it started when the run ends.

`--model` accepts a public numeric ID or model name from `/model`. `--effort`
accepts `default`, `low`, `balanced`, or `deep`. Both flags apply only to the
current process, including when you start an interactive session with them.
[Read the scripting guide](https://thegit.ai/docs/cli/scripting).

## Models and reasoning effort

Type `/model` to choose with **↑ / ↓**, and adjust a model's reasoning effort
with **← / →** in the same panel: **Default / Low / Balanced / Deep**.
**Enter** saves the selected model's choice for this project; **Esc** cancels.
Each model remembers its own choice across new and resumed sessions.
In short terminals, the list scrolls around the highlighted model and shows how
many models are above and below. Use **PageUp / PageDown** to move a page, or
**Home / End** to reach the first or last model. Effort controls stay visible.
A model your plan does not include stays in the list, grayed out with the
reason, and **Enter** does not select it. Every paid plan (Lite, Plus, Pro and
Ultra) has every model; a free account runs on **Auto**, which picks the model
for each session. On a paid plan, the footer names it after **TheGitAI**.
The picker shows a model's effort beside its name when it is not Default, and
the footer always shows it. The footer labels
agent mode separately as `Mode: ...`; narrow terminals place it on the next
line, keeping both settings visible while idle and working.

Default uses TheGitAI's current recommended setting for the model. Low favors
quicker responses, Balanced balances depth and speed, and Deep favors thorough
reasoning and may take longer and cost more. Choosing Default again clears your
override. Switching models preserves your conversation.
An invalid project preference file loads Default effort; saving refuses to
overwrite it until the file is repaired or removed.

## When the connection drops

A dropped connection does not end your turn. The CLI shows
`Connection interrupted · retrying in 10s · retry 1/3` under the working timer,
waits ten seconds, and reconnects to the same turn - it never starts the request
over, and a command, edit or browser action that already ran is not run again.
It tries three times. Once it is back, the turn simply continues and a short
`Connection restored` note stays in the transcript.

The same applies when you start `ai` while TheGitAI is briefly unavailable:
startup shows `Couldn't reach TheGitAI (…) · retrying in 10s · retry 1/3` and
waits up to three times before giving up.

If TheGitAI itself restarted while it was working, the turn cannot resume
where it was. It continues instead: the CLI sends your request once more with
the steps that already finished on your machine and everything you told it
during the turn, and the work picks up from there - a command that already ran
is not run again, and a correction you made still stands - with a short
`Server restarted` note in the transcript.

Press Esc at any point to stop the turn instead. If all three retries fail, the
turn ends with an error that names what was interrupted, notes that some actions
may already have completed, and leaves anything you had queued in the composer
rather than sending it on top of a turn whose outcome is unknown.

## MCP servers

Connect external tools with the Model Context Protocol (MCP). TheGitAI supports
local **stdio** servers and remote **Streamable HTTP** servers through the
official MCP SDK.

**MCP servers are optional.** TheGitAI works without any. Add one only if you want
to connect a tool or service you already use.

The commands below are examples. They use two public servers, Context7 (library
documentation) and Playwright (a separate test browser), to show how it works. You
don't need either one. Put your own server's name and address in their place:

```bash
# Example: add a remote server
ai mcp add --transport http context7 https://mcp.context7.com/mcp

# Example: add a local server
ai mcp add playwright -- npx -y @playwright/mcp@latest --headless --isolated

# See, check, turn off, turn on or remove a server you added
ai mcp list
ai mcp get context7
ai mcp disable playwright
ai mcp enable playwright
ai mcp remove playwright
```

Inside a chat, run **`/mcp`** to connect and see each server's status and tools.
Configured tools are connected in parallel and made available to the active
model. Tool lists are cached for one minute and refreshed when the server reports
a change. Failed connections wait one minute before retrying; `/mcp` retries
immediately, and a check you cancel is retried on the next turn. Ask normally, or name the server when you want it used - for
example, “Use Context7 to check the current API for this library.” Configuration
changes apply on the next turn or `/mcp`; they do not change an in-flight turn.
`ai mcp list` shows configuration without starting servers. `get` shows metadata
without printing URLs, arguments, or credential values.

If your server needs a key or a sign-in token, use headers or explicitly pass
environment variables. For example:

```bash
# Example: a server that needs an API key. Set the key in your environment first.
# Single quotes keep the placeholder in the config instead of saving the key itself.
ai mcp add --transport http docs https://mcp.context7.com/mcp \
  --header 'Authorization: Bearer ${CONTEXT7_API_KEY}'

ai mcp add --env SERVICE_TOKEN='${SERVICE_TOKEN}' local-tools -- my-mcp-server
```

The short flags `-t`, `-e` and `-H` mean `--transport`, `--env` and `--header`.
`-s user` / `--scope user` is accepted; project and local scopes are unavailable.

Values support `${VARIABLE}` and `${VARIABLE:-default}` expansion when connecting.
Missing variables produce a visible connection error. Local servers inherit a
small standard environment (such as PATH and HOME); explicitly pass service
credentials with `--env`. A local server starts in the current repository.

If a server's own instructions give you JSON, you can paste it. For example:

```bash
ai mcp add-json docs '{"type":"http","url":"https://mcp.context7.com/mcp"}'
ai mcp add-json local-tools '{"command":"my-mcp-server","args":[],"env":{}}'
```

Configuration is saved for your user on this machine, in `mcp.json` under the
TheGitAI state directory. `ai mcp list` prints the exact path. On Linux and macOS,
the default is `~/.local/state/thegitai/mcp.json` (or under `XDG_STATE_HOME`);
on Windows it is `%USERPROFILE%\.thegitai\mcp.json`. The file uses an
`mcpServers` object keyed by server name; each
entry accepts `disabled` and an optional `timeout` in milliseconds (1,000–300,000,
default 60,000). The CLI does not load project `.mcp.json` files.

**Approvals and limits:** Default mode asks before each MCP call; you can approve
one call or allow that specific server/tool for the session. `/new` clears these
grants. Bypass mode approves MCP calls automatically. Plan mode blocks MCP calls,
including tools a server labels read-only. Adding a local server authorizes
starting its configured program; only add servers you trust. MCP servers can
access files or external services using their own permissions, and their changes
are not covered by TheGitAI's file-edit undo.

Server credentials and connection settings stay on your machine. Discovered tool
names, descriptions and schemas, call arguments, and results are used for your
model requests. Text, structured results, and images are supported. Audio and
binary resources are reported as unsupported. Timeouts or disconnects can leave
an action's outcome unknown; TheGitAI does not automatically repeat MCP calls.

This release supports MCP **tools**, up to 128 tools / 100 KiB of definitions per
turn (about 25,600 estimated tokens). Tool descriptions can contain up to 4,096
characters. Servers are admitted in configuration order; a server exceeding a
limit is shown as unavailable in `/mcp` while chat continues with the other tools.
Invalid server entries are shown individually and can be disabled or removed with
`ai mcp`. Invalid JSON disables MCP tools for the turn and is shown by `/mcp`;
repair the file before using configuration commands.

MCP results share a 25,000 estimated-token limit across text and structured
content, enough for a typical browser page snapshot to arrive whole. Larger
results keep the start and end of their long text blocks, mark the omitted
middle and report the original size, so the agent can request a narrower query;
short blocks stay whole. Duplicate JSON text accompanying a structured result is
included once.

The SDK client runtime is bundled with the CLI at reviewed versions; installing
MCP support adds no runtime npm dependencies.

Browser-based OAuth login, standalone MCP resources/prompts, older SSE-only
servers, and plugin installation are not included. A server you add can have its own
requirements, such as an API key, usage limits or an installed browser.

Run `ai mcp --help` for the command reference.

## Skills

A skill teaches TheGitAI a repeatable workflow: a folder with a `SKILL.md`
file, plus any reference files or scripts it needs. Skills are optional. For
example, the `SKILL.md` of a skill called `release-notes`:

```markdown
---
name: release-notes
description: Write release notes from merged pull requests. Use when the user asks for release notes or a changelog entry.
argument-hint: <version>
---

1. Run scripts/collect-prs.sh $ARGUMENTS to list the merged pull requests.
2. Follow references/style.md for headings and tone.
```

Put it in `~/.thegitai/skills/<name>/` to use it in every project, or in
`<project>/.thegitai/skills/<name>/` to share it with a repository; yours wins
when both have the same name. Folders for other tools, such as
`.agents/skills`, are not read. `name` (lowercase letters, digits and single
hyphens, matching the folder) and `description` (what it does and when to use
it, up to 1024 characters) are required; `disable-model-invocation: true` makes
a skill run only when you type it, and `argument-hint` is shown in the command
picker.

TheGitAI keeps only each skill's name and description in view and loads the
full instructions when a request matches. Its scripts go through the normal
approvals. Type `/<name> [what to do]` to run a skill yourself; the text after
the name replaces `$ARGUMENTS`. `/skills` lists your skills and explains any that
did not load. `/skills add <source>` installs one from GitHub
(`owner/repo/path`, optionally `@ref`, or a URL; set `GITHUB_TOKEN` for private
repositories) or a local folder after showing what it contains; add `--project`
to install it into the current project. Ask the agent to "create a skill that
..." or run `/skill-creator` to make one.

## Memory

TheGitAI remembers what you teach it. When you correct it, state a lasting
preference, or make a decision the code does not show, it saves the lesson
without being asked, and a short "Memory updated" line says so. Memory is a set
of topics, one Markdown file each with a dated entry for every lesson, per
project or personal for every project. It stays on your computer and is never
stored on our servers.

When something changes, tell it, and it updates or forgets just that entry and
keeps the rest of the topic.

Use `/memory` to list topics, `/memory show <n>` to read one and
`/memory delete <n>` to remove one. You can also edit the files directly.
`/memory project off` pauses both personal and project memory here.
`/memory project on` restores it if memory is enabled globally.
`/memory off` and `/memory on` control all projects. Turning memory off
keeps your files and existing chat history.

## Project instructions

TheGitAI follows the `AGENTS.md` or `AGENT.md` at your project's
root on every request, so your project's rules apply without repeating them. The
file is optional.

## Notifications

Press Ctrl+G or run `/notify` to get a desktop notification when a turn ends or
is waiting for you while the terminal is in the background.

## Chrome browser control

The TheGitAI Chrome extension is optional. Install it from the
[Chrome Web Store](https://chromewebstore.google.com/detail/thegitai/jipbjphlelfilkhdjkfdficafjhgjfmk)
if you want the agent to work in your Chrome. After installing it, start `ai` normally and ask about your current tab or a website task. It uses
your existing Chrome profile, website sessions, and terminal login. Connection
is automatic; no setup/start command, second sign-in, or manual tab attachment
is required. Tabs used by the agent join a TheGitAI tab group in an existing
window. The conversation stays in your terminal. With more than one Chrome
profile connected, TheGitAI asks which one to use the first time it acts in
the browser, with the one you used last as the default, and keeps that profile
for the conversation, including after `/resume`.

Default mode asks before using a website and can remember that site for the
session. Bypass all permissions allows browser actions; Plan mode reads pages
without clicking, typing, or navigating. Use Stop/Resume in the extension popup to
pause browser control, or Disable to disconnect it. Chrome's protected pages,
including browser settings and extension management, cannot be controlled.

## Structured questions


The agent can pause its current turn to ask up to four related questions in one
form. Use **↑ / ↓**, the displayed option number, or **Enter** to choose, and
**← / →** to move between questions. **Something else / add details** is the
numbered final option; focus it and type, paste, or press **Enter** to add a
single-line note; **Enter** commits it and moves on the way any other choice
does - to the next question, or to **Submit answers** on the last one - without
submitting the form. On single-select questions it is mutually exclusive with
the listed choices, and **↑ / ↓** leaves its editor when the note is empty.
Multi-select questions toggle choices. The last question has an explicit
**Submit answers** row. **Esc** closes an open note first and otherwise cancels
the form; **Ctrl+C** cancels the whole turn.

Only the option you are on shows its description, so the whole form - every
option, the note row, **Submit answers**, and the key hints - stays on screen
without scrolling. Move between options to read the others.

Answers return to the same turn, and completed question/answer records remain
readable when the session is resumed. Default, Bypass all permissions, and Plan
modes all support the form; Bypass all permissions does not choose answers for
you.

## Progress updates

While it works, the agent posts short updates in the conversation: how it will
approach the request, then what it found, a change of plan, or a blocker. Under
each update, the reads and searches it did next fold into one muted line, such
as `Read 5 files · searched 2 patterns`, and each command it ran is listed as
`$ npm test`. File edits keep their own diff rows, the latest steps and the
running command's output still show live above **Working**, and the updates stay
in the transcript after the answer.

## Visible to-do list

For larger multi-step tasks, the agent keeps a compact to-do list on screen so
you can see what it plans to do, what it is working on right now, and what is
already done.

- While the agent works, the list sits at the bottom of the live **Working**
  area, right above where you type, and updates as steps start and finish -
  one step in progress at a time - so it stays visible even when tool output
  above it runs long.
- When the turn ends, a final snapshot of the list stays readable in the
  transcript, and the footer shows a small progress chip (e.g. `◐ 4/6 to-dos`)
  while steps remain open.
- The agent's current reasoning stays visible too, right below the list, in a
  compact one-line form so it doesn't compete with the list for space.
- The list is managed entirely by the agent; simple one-step requests skip it.

## Background jobs

Some commands are meant to keep running - a dev server, a file watcher, a local
API. TheGitAI runs these as **background jobs**, so the agent can start a server,
work against it live, and stop it when the task is done, all in one session.

- Each job's block in the transcript updates on its own with a live tail of its
  latest output, and a compact indicator keeps you aware of what's still running.
- Type `/jobs` to open a picker: **↑ / ↓** to move, **Enter** to expand a job and
  read its output inline, **k** to stop it, **Esc** to close.
- `/jobs output <id>` prints a job's full output, and `/jobs kill <id>` stops one
  by id.
- When waiting for a job is all that's left, the agent can hand control back to
  you and continue automatically once the job finishes on its own.
- When you end the session, TheGitAI stops its background jobs for you.

Read the full [TheGitAI documentation](https://thegit.ai/docs).

## Documentation

The manual is in [docs/](docs/README.md) and in the [TheGitAI documentation](https://thegit.ai/docs)
on the website.

- **Get started:** [Introduction](docs/getting-started/introduction.md), [Installation](docs/getting-started/installation.md), [Authentication](docs/getting-started/authentication.md), [Plans and usage](docs/getting-started/plans-and-usage.md)
- **CLI:** [Overview](docs/cli/overview.md), [Run from a script](docs/cli/scripting.md), [Sessions and modes](docs/basics/sessions-and-modes.md), [Chat commands](docs/basics/chat-commands.md), [Keyboard and mouse](docs/basics/keyboard-and-mouse.md), [Voice dictation](docs/basics/voice-dictation.md), [Saved sessions](docs/sessions/saved-sessions.md), [Prompt history](docs/sessions/prompt-history.md), [CLI reference](docs/reference/cli-reference.md)
- **Desktop App:** [Overview](docs/desktop/overview.md), [Install](docs/desktop/install-the-desktop-app.md), [Projects and chats](docs/desktop/projects-and-chats.md), [Files and changes](docs/desktop/files-and-changes.md), [MCP and skills](docs/desktop/mcp-and-skills.md), [Memory](docs/desktop/memory.md), [Voice dictation](docs/desktop/voice-dictation.md), [Settings](docs/desktop/settings.md), [Update and remove](docs/desktop/update-and-remove.md)
- **Browser Control:** [Overview](docs/browser-control/overview.md), [Install the extension](docs/browser-control/install-the-extension.md), [What to ask for](docs/browser-control/what-to-ask-for.md), [Staying in control](docs/browser-control/staying-in-control.md), [Privacy](docs/browser-control/privacy.md), [If it does not connect](docs/browser-control/if-it-does-not-connect.md)
- **Computer Control:** [Overview](docs/computer-control/overview.md), [Your screen or the background](docs/computer-control/your-screen-or-the-background.md), [Set up on Linux](docs/computer-control/set-up-on-linux.md), [Set up on macOS](docs/computer-control/set-up-on-macos.md), [Set up on Windows](docs/computer-control/set-up-on-windows.md), [If something blocks it](docs/computer-control/if-something-blocks-it.md)
- **Features:** [What it can do](docs/core-features/what-it-can-do.md), [Models](docs/core-features/models.md), [MCP servers](docs/core-features/mcp-servers.md), [Project instructions](docs/core-features/project-instructions.md), [Skills](docs/core-features/skills.md), [Memory](docs/core-features/memory.md), [Background jobs](docs/core-features/background-jobs.md), [Parallel work and task progress](docs/core-features/parallel-work-and-task-progress.md), [Documents, images and web](docs/core-features/documents-images-and-web.md), [UI testing](docs/core-features/ui-testing.md), [Undo and restore](docs/core-features/undo-and-restore.md)
- **Safety and privacy:** [Approvals and guardrails](docs/safety/approvals-and-guardrails.md), [Trust and privacy](docs/safety/trust-and-privacy.md)
- **Help:** [Troubleshooting](docs/reference/troubleshooting.md)

## About this repository

This repository is source-visible so you can inspect the client that runs on
your machine: the TypeScript CLI and the Rust terminal UI, local file and shell
tools, approvals, path containment, redaction, patch application, undo, and
local session storage. Server-owned behavior is not included.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

Proprietary and source-visible. This source is published for inspection and
trust verification only; it is not open source. Copying, redistribution,
commercial use, sublicensing, derivative distribution, or use as a standalone
cloned product or hosted service is not permitted. See [LICENSE](LICENSE).
