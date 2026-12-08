# Approvals & Guardrails

Also at [thegit.ai/docs/safety/approvals-and-guardrails](https://thegit.ai/docs/safety/approvals-and-guardrails)

Default mode asks before file edits, shell commands, browser actions and MCP
tool calls. Bypass mode approves those actions automatically, except that
TheGitAI still asks before it first uses your Chrome in a session, and before it
uses apps on your computer.

## Approvals

- TheGitAI asks before running shell commands or applying file edits.
- At each prompt, choose **Approve once**, a session grant for the displayed
  action, or **Deny**. Deny is selected initially.
- A shell command's prompt also says in one line why TheGitAI wants to run it.
- With **Deny** selected, you can type a note, such as "run the tests first".
  TheGitAI gets your words with the denial and works from them. In the desktop
  app, type the note in the box above the buttons.
- `-y` / `--yes` at startup auto-approves every shell command and file edit for
  the whole session, including MCP tool calls.

### MCP servers

MCP approvals cover one call or one specific server/tool for the session. Shell
command approval does not grant MCP access, and `/new` clears remembered grants.
Plan mode blocks MCP calls, including tools a server labels read-only.

Adding a local MCP server authorizes starting its configured program. Servers use
their own filesystem and service permissions; their changes are not covered by
TheGitAI’s built-in file-edit undo. See [MCP Servers](../core-features/mcp-servers.md).

### Password prompts

If an approved `sudo` command needs a password, the terminal UI and the desktop
app show the exact command and keep the password **masked and local**. The password is never sent
to the model or the server.

## Guardrails

- **Repo containment** - file and shell operations are confined to the target
  repo root.
- **Ignore rules** - vendor, generated, and sensitive directories (like
  `.git`, `node_modules`, and build output) are excluded from search and
  listing.
- **Command safety** - shell commands require confirmation unless `-y` is used,
  and managed background jobs remain visible and controllable through `/jobs`.
- **Write freshness** - edits are checked against freshly read file content so
  the agent cannot silently overwrite a newer version it did not inspect.
- **Recovery** - assistant edits are journaled, and checkpoint restore refuses
  to overwrite unknown current content.

Long-running commands such as dev servers and watchers run as managed
[background jobs](../core-features/background-jobs.md). They require the normal
command approval in Default mode and are unavailable in read-only Plan mode.

> [!TIP]
> Prefer Default mode for unfamiliar work so you can review each command and edit
> as it comes up. Reserve `-y` for tasks you've already scoped and trust.
