# Sessions & Modes

Also at [thegit.ai/docs/basics/sessions-and-modes](https://thegit.ai/docs/basics/sessions-and-modes)

## Start a session

Run `ai` inside a repository to start an interactive chat session:

```bash
# start an interactive session in the current repo
ai

# start with your first request already typed
ai "add validation to the signup handler"
```

The agent works against the repo in your current directory and keeps the full
conversation in the live session as you go.

## Modes

A session runs in one of three modes. The mode controls how the agent asks for
approval and which tools it can use.

| Mode | Behavior |
|------|----------|
| **Default · Ask for Approval** | Asks before running shell commands, applying file edits, and touching a website. Once you answer "Always allow" for one of those, Default stops asking for it. |
| **Bypass all permissions** | Approves every command, file edit, deletion and browser action for the rest of the session, without asking. It still asks once before using your Chrome, and before using apps on your computer. Shown in red in the footer. Blocked commands stay blocked. |
| **Plan** | Read-only. The agent can inspect, ask typed questions, and plan, with file-reading shell commands only. It will not edit files or run tests, builds, diagnostics, package managers, project code, or network probes. |

### Start in Bypass all permissions mode

```bash
ai -y
```

The `-y` / `--yes` flag starts the session in Bypass all permissions mode,
approving every shell command and file edit for the whole session.

> [!TIP]
> The footer names the current mode and how to change it; press **?** on an
> empty composer for the full keyboard-and-mouse panel. Inside the session, press
> **Shift+Tab** to cycle Default → Bypass all permissions → Plan. It works between turns; while the agent is working the
> footer flashes "Mode locked while the agent is working" and the mode stays put,
> so the rules never change under a turn already in flight. Mode is session-local
> and resumes in Default mode.

> [!TIP]
> Use Plan mode when you want the agent to investigate and propose an approach
> without touching anything. Switch to Default or Bypass all permissions when you're ready
> to let it make changes.

## When it asks you a question

When a decision is yours, the agent pauses and asks up to four related questions in one form. Choose an option for each, or add a note of your own, and your answers go back into the same turn. This works in every mode, and Bypass all permissions never answers for you.
