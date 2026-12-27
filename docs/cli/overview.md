# TheGitAI CLI

Also on the website: [TheGitAI CLI](https://thegit.ai/docs/cli/overview)

TheGitAI works from the command line next to any editor, on macOS, Linux and Windows. It is the same agent as the [desktop app](../desktop/overview.md), with the same account and plan.

## Install it

```bash
npm i -g @thegitai/cli
```

Then run `ai` in any project folder. It signs you in the first time. Node.js 22 or newer is required. If `ai` is already taken on your machine, `thegitai` starts the same CLI. See [Installation](../getting-started/installation.md).

## Run from a script

Use `ai -p "<request>"` to run one request from a shell script, cron, or CI.
Capture the final answer from stdout and check the exit status.
[See scripting examples](scripting.md).

## Long command logs and searches

The CLI includes warnings even when a foreground command succeeds. It shows the beginning and end of a long log and saves the captured output in a private temporary folder on your computer. The agent can read specific lines there without running the command again. If a stream exceeds 1,048,576 characters, the saved log marks the missing middle.

Long code searches use the same folder. The saved results respect the requested match limit.

## Keys to know first

| Key | What it does |
| --- | --- |
| **Enter** | Send a prompt, or queue a follow-up while it works. |
| **Shift+Tab** | Switch between Default, Bypass all permissions and Plan. |
| **Esc** | Clear the message box, or cancel the turn while it works. |
| **?** | Show every key, on an empty message box. |

## Commands to know first

| Command | What it does |
| --- | --- |
| `/model` | Switch models without clearing the conversation. |
| `/resume` | Go back to a saved session for this repository. |
| `/jobs` | See and stop background jobs. |
| `/skills` | List your skills. |
| `/mcp` | Check your MCP servers. |
| `/usage` | See your usage and reset times. |

## Notifications

Press **Ctrl+G** or run `/notify` to turn desktop notifications on or off. One arrives when a turn ends and when a permission prompt or a question is waiting for you, but only while the terminal is in the background. TheGitAI remembers the choice between sessions.

## Around the holidays

From December 15 to 30, a new session opens on a small Christmas tree drawn like `git log --graph`, with lights that twinkle. On December 31 and January 1, the new year lands as a commit on top of the old one. The picture goes away with your first message, follows your computer's date, and is gone on January 2. In a short terminal you see only the greeting.

## Next

- [Sessions and modes](../basics/sessions-and-modes.md)
- [Chat commands](../basics/chat-commands.md)
- [CLI reference](../reference/cli-reference.md)
