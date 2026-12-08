# Memory

Also at [thegit.ai/docs/core-features/memory](https://thegit.ai/docs/core-features/memory)

TheGitAI remembers what matters between sessions: a correction you made, a lasting preference, a decision the code does not show. You do not have to ask, and you can also say "remember this". When it saves something, a short "Memory updated" line appears under its reply.

## Where memory lives

Memory is a set of topics, such as `deploy` or `code-style`. Each topic is a Markdown file on your computer with a dated entry for every lesson, so you can see how it changed over time. TheGitAI never stores them on its servers.

| Topics | Applies to | Location on Linux and macOS |
|--------|------------|-----------------------------|
| Project | This project only | `~/.local/state/thegitai/projects/<project>/memory/` |
| Personal | Every project | `~/.local/state/thegitai/memory/` |

On Windows they are under `%LOCALAPPDATA%\thegitai`. Each folder has an `INDEX.md` listing its topics. You can edit or delete the files in any text editor. Notes saved by an earlier version become topic files the first time you use this one.

## When memory is used

A topic is added to your message only when it applies to what you asked, so most messages carry none. TheGitAI can also search your memory while it works. Topics travel with your request so the agent can read them for that turn, and they are not kept afterwards.

Entries can go out of date, so TheGitAI checks them against your code before relying on them.

## Manage your memory

| Command | What it does |
|---------|--------------|
| `/memory` | List your topics, where they are saved and when each was updated. |
| `/memory show <number>` | Show a topic's file. |
| `/memory delete <number>` | Delete a topic. |
| `/memory off` | Stop saving and using memory. Your topics are kept. |
| `/memory on` | Turn memory back on. |

For a rule that should apply to every task, use [project instructions](project-instructions.md) instead.
