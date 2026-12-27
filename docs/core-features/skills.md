# Skills

Also on the website: [Skills](https://thegit.ai/docs/core-features/skills)

A skill teaches TheGitAI a repeatable workflow: release notes in your format, a
deploy checklist, filling a PDF form with a script. Skills are optional, and
TheGitAI works without any.

A skill is a folder with a `SKILL.md` file, plus any reference files or scripts it
needs. For example, a skill called `release-notes` could look like this:

```text
~/.thegitai/skills/release-notes/
  SKILL.md
  references/style.md
  scripts/collect-prs.sh
```

```markdown
---
name: release-notes
description: Write release notes from merged pull requests. Use when the user asks for release notes or a changelog entry.
argument-hint: <version>
---

1. Run scripts/collect-prs.sh $ARGUMENTS to list the merged pull requests.
2. Follow references/style.md for headings and tone.
```

## Where skills live

| Folder | Who gets it |
|--------|-------------|
| `~/.thegitai/skills/<name>/` | You, in every project. |
| `<project>/.thegitai/skills/<name>/` | Everyone who works in that repository. |

If both folders have a skill with the same name, yours wins. Folders for other
tools, such as `.agents/skills`, are not read, so a skill written for another
agent never loads by accident. To use one of those on purpose, install it with
`/skills add` (below).

## Writing SKILL.md

- `name` (required): lowercase letters, digits and single hyphens, up to 64
  characters, and the same as the folder name.
- `description` (required, up to 1024 characters): what the skill does and when
  to use it. This is how TheGitAI decides a skill fits a request, so name the
  situations and the words someone would actually type.
- `disable-model-invocation: true` (optional): the skill runs only when you type
  it, never on its own.
- `argument-hint` (optional): shown next to the skill in the `/` command picker.
- `license`, `compatibility`, `metadata` and `allowed-tools` are accepted and
  ignored.

Keep the instructions short and step by step. Put long reference material in
`references/` and reusable code in `scripts/`, and refer to them by their path
inside the skill folder.

## How TheGitAI uses them

TheGitAI keeps only each skill's name and description in view. When a request
matches a skill, it loads the full instructions, then reads the skill's files
and runs its scripts as it needs them. Scripts go through the same approvals as
any other command, and Plan mode stays read-only. Skills you add or edit apply
from your next message; there is nothing to restart.

## Running a skill yourself

Type `/` and the skill's name, with anything after it. For example:

```text
/release-notes 2.4.0
```

Skills appear in the `/` command picker. The text after the name replaces
`$ARGUMENTS` in the instructions, or is passed along when the skill has no
placeholder.

## Listing skills

`/skills` lists your personal, project and built-in skills, and explains any
that did not load: a missing description, a name that does not match its folder,
or a project skill hidden by a personal skill with the same name.

## Installing a skill

`/skills add <source>` shows the skill's description and files, says whether it
includes scripts, and asks before installing. The lines below are examples of what
it accepts. Put your own source in their place:

```text
/skills add owner/repo/path/to/skill
/skills add owner/repo/path/to/skill@v2
/skills add https://github.com/owner/repo/tree/main/path/to/skill
/skills add ~/Downloads/my-skill
```

Skills install into `~/.thegitai/skills/`; add `--project` to install into the
current project instead. Nothing in the skill runs at install time, and an
existing skill with the same name is never overwritten. For a private GitHub
repository, set `GITHUB_TOKEN` first. In a very large repository, name the
skill's folder rather than the whole repository. Only install skills you trust: a skill's
instructions and scripts are written by whoever published it.

## Making a skill

Ask TheGitAI to "create a skill that ...", or run `/skill-creator`. It asks what
it needs, writes the folder for you, and the new skill is ready on your next
message.
