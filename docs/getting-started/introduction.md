# Introduction to TheGitAI

Also on the website: [Introduction to TheGitAI](https://thegit.ai/docs/getting-started/introduction)

TheGitAI is a next-gen multimodal AI coding agent across CLI, desktop app, and
Chrome for Linux, macOS, and Windows. Give it the outcome you want: it
understands complex codebases, ships multi-file features, runs your project and
background services, verifies real changes, and extends into your signed-in
browser and native desktop applications.

The session stays anchored to the repository in your current directory. Local
repository search, file edits, shell commands, approvals, and recovery run on
**your machine**. Model inference and server-executed research tools run on the
**TheGitAI server**.

> [!TIP]
> New here? Your shortest path to a real result is two commands - `ai` signs you
> in on the way if you aren't already:
>
> ```bash
> npm i -g @thegitai/cli
> cd your-project && ai
> ```
>
> `your-project` is an example. Use the name of your own project folder. The CLI
> needs [Node.js 22 or newer](https://nodejs.org/en/download).

Prefer a window? [Install the desktop app](../desktop/install-the-desktop-app.md)
and open a project there with the same account. It doesn't need Node.js.

## Ask for the finished outcome

You do not need to decompose a task into a chain of tiny prompts. Start with the
result and the evidence you expect. For example:

```text
Trace the failing signup test, fix the underlying validation, run the focused
suite, check the final diff for regressions, and update the signup guide.
```

The agent can publish a visible task list, investigate independent paths in
parallel, keep a dev server running in the background, and carry the same task
through implementation and verification.

## What you can do with it

In one session, TheGitAI can:

- **Understand** - search the repository, read the relevant files and related
  tests, and gather current web context.
- **Change** - create, patch, replace, and delete files across an implementation,
  its tests, configuration, and documentation.
- **Run** - use the shell, diagnostics, scratch scripts, and up to eight managed
  background processes in the real project environment.
- **Verify** - run tests, builds, linters, typecheckers, and final-diff checks as
  evidence for the handoff.
- **Work beyond source** - read PDFs, spreadsheets, and Word documents; edit
  visible DOCX text; inspect screenshots; and fetch public web pages.
- **Reach past the repository** - work in the Chrome you are already signed in
  to, use apps on your computer, call tools from your MCP servers, and follow the skills you teach it.
- **Stay controllable** - ask for approval, operate read-only in Plan mode, undo
  assistant edits, restore checkpoints, and resume repo-scoped sessions.

See [What It Can Do](../core-features/what-it-can-do.md) for the complete manual
or explore the visual [features page](https://thegit.ai/features).

## How a turn works

Each turn follows a tool-using loop:

1. Your message is added to the live session history.
2. The agent gathers the most relevant context from your repo.
3. The current mode controls approval behavior and which tools are available.
4. The model receives your request, the relevant context, and the available
   tools.
5. The model either answers directly or calls a tool.
6. The loop continues until the model is done.

Local file, search, and shell tools run on your machine; the model runs on the
TheGitAI server. In Default mode, you approve actions that touch files or the
shell. Bypass all permissions and Plan mode let you deliberately choose a different level
of autonomy.

## Where to go next

- [Installation](installation.md) - get the CLI on your
  machine.
- [Desktop app](../desktop/overview.md) - work in a window.
- [Browser Control](../browser-control/overview.md) and [Computer Control](../computer-control/overview.md) - work beyond the terminal.
- [Authentication](authentication.md) - sign in to TheGitAI.
- [Sessions & modes](../basics/sessions-and-modes.md) - start working and pick
  the right mode.
- [What it can do](../core-features/what-it-can-do.md) - understand the full
  capability set.
