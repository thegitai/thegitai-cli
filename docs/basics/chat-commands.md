# Chat Commands

Also on the website: [Chat Commands](https://thegit.ai/docs/basics/chat-commands)

Inside a session, type a slash command to control the conversation or your
account. Slash commands are handled locally and are not sent to the model as
prompts, except `/<skill>`, which runs one of your skills.

| Command | Description |
|---------|-------------|
| `/help` | Show the in-session help. |
| `/mcp` | Check configured MCP connections and list available tools. |
| `/skills` | List your personal, project and built-in skills, and any that failed to load. |
| `/skills add <source>` | Install a skill from GitHub or a local folder; add `--project` to install it into this project. |
| `/<skill> [what to do]` | Run one of your skills. Skills appear in the `/` command picker. |
| `/memory` | List local topics, `show` or `delete` a topic, or turn memory `off` or `on` globally or with `/memory project off` and `/memory project on`. See [Memory](../core-features/memory.md). |
| `/about` | Show the installed version and platform information. |
| `/usage` | Show account usage percentage and reset times. |
| `/usage reset` | Use your free monthly reset of the 5-hour and weekly limits (Plus and Pro). Run it again to confirm. |
| `/model` | List the supported models and pick one interactively. |
| `/model <id>` | Switch the active model without clearing history. |
| `/resume` | Choose a saved local session for this repo and resume it. |
| `/jobs` | Open the background jobs picker: browse running jobs, expand one to read its output, or stop it. |
| `/jobs output <id>` | Print a background job's full captured output into the transcript. |
| `/jobs kill <id>` | Stop a background job by id. |
| `/report` | Open the private form for bugs and feature requests on the TheGitAI website. |
| `/new` | start a new conversation; this session remains saved |
| `/exit` | Quit the session. |

Run `/keybindings` to change the keys for switching modes, pasting images, opening background jobs, and turning notifications on or off.

## MCP connections

MCP servers are optional. `/mcp` connects the ones you added and shows their status and tools. Setup uses
`ai mcp add` from your terminal; changes apply on the next turn or `/mcp`. See
[MCP Servers](../core-features/mcp-servers.md).

## Skills

`/skills` lists the skills TheGitAI can use and explains any that did not load.
`/skills add` installs one from GitHub (`owner/repo/path` or a URL) or from a
local folder, and `/<name>` runs a skill directly. See
[Skills](../core-features/skills.md).

## Switching models

`/model` lists the models the server currently offers and lets you choose one.
`/model <id>` switches to a model directly without clearing your conversation,
so you can change models mid-task and keep your history.

## Managing background jobs

`/jobs` opens a picker for long-running commands the agent has started - dev
servers, watchers, and the like. Use **↑ / ↓** to move, **Enter** to expand a
job and read its recent output inline, **k** to stop it, and **Esc** to close.
`/jobs output <id>` and `/jobs kill <id>` do the same by id. See
[Background Jobs](../core-features/background-jobs.md) for the full picture.

## Queuing a follow-up

Slash commands control the session, but normal prompts can also be entered while
the agent is busy. Press **Enter** to queue one follow-up, **↑** to recall it for
editing, or **Esc** to cancel the queued message without cancelling the active
turn. See [Parallel Work & Task Progress](../core-features/parallel-work-and-task-progress.md).

> [!TIP]
> `/new` saves the current session and starts a separate conversation. Use
> `/resume` to return to any saved session later.
