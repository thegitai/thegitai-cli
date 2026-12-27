# Project Instructions

Also on the website: [Project Instructions](https://thegit.ai/docs/core-features/project-instructions)

Put the rules of your project in an `AGENTS.md` at the root of the repository:
how to run the tests, what never to change, how commits and pull requests should
look. TheGitAI follows them on every request. The file is optional.

## What is loaded

| File at the project root | Loaded |
|--------------------------|--------|
| `AGENTS.md`, `AGENT.md` | Yes, on every request |
| Anything else | Read when it applies to the task |

- Names match in any letter case, so `agents.md` counts too.
- When both `AGENTS.md` and `AGENT.md` exist, both are loaded. A file that is a
  link or copy of the other is loaded once.
- Instruction files inside subfolders are not loaded automatically. TheGitAI
  reads them when it works in that folder.
- Each file is loaded up to about 32 KB, and all of them together up to about
  64 KB. Past that, TheGitAI is told where a file continues, or which file did
  not fit, and reads the rest itself.

## How they apply

The files are the project's rules, and your messages come first: when you ask
for something the file says not to do, TheGitAI follows you. Instructions in a
file never make it do anything harmful or skip an approval.

Secrets such as API keys in these files are redacted before they leave your
computer, the same as when TheGitAI reads any other file. A link that points
outside the project is never followed.

For a workflow you repeat, such as release notes or a deploy checklist, write a
[skill](skills.md) instead.
