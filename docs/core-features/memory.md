# Memory

Also at [thegit.ai/docs/core-features/memory](https://thegit.ai/docs/core-features/memory)

TheGitAI remembers what matters between sessions: a correction you made, a lasting preference, a decision the code does not show. You do not have to ask, and you can also say "remember this". When it saves something, a short "Memory updated" line appears under its reply.

## Where memory lives

Memory is a set of topics, such as `deploy` or `code-style`. Each topic is a Markdown file on your computer with a dated entry for every lesson, so you can see how it changed over time. TheGitAI never stores them on its servers.

| Topics | Applies to | Location on Linux and macOS |
|--------|------------|-----------------------------|
| Project | This project only | `~/.local/state/thegitai/projects/<project>/memory/` |
| Personal | Every project | `~/.local/state/thegitai/memory/` |

On Windows they are under `%USERPROFILE%\.thegitai`. Each folder has an `INDEX.md` listing its topics. You can edit or delete the files in any text editor.

## When memory is used

TheGitAI uses a saved note when it applies to what you asked. Entries can go out of date, so it checks them against your project before relying on them.

If a decision changes, tell TheGitAI what changed. It updates or forgets just that entry and keeps the rest of the topic. For example, if your team changes its review process, you can ask it to forget just the old review schedule.

## Manage your memory

| Command | What it does |
|---------|--------------|
| `/memory` | List your topics, where they are saved and when each was updated. |
| `/memory show <number>` | Show a topic's file. |
| `/memory delete <number>` | Delete a topic. |
| `/memory project off` | Pause reads and saves for both personal and project topics here. |
| `/memory project on` | Allow memory here when it is on globally. |
| `/memory off` | Pause memory everywhere. |
| `/memory on` | Resume memory except in projects where you paused it. |

Both switches start on. Pausing keeps your files and existing conversation history. You can also change these settings in [Desktop](../desktop/memory.md).

For a rule that should apply to every task, use [project instructions](project-instructions.md) instead.
