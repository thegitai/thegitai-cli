# Run TheGitAI from a Script

Also on the website: [Run TheGitAI from a Script](https://thegit.ai/docs/cli/scripting)

Use `ai -p` (or `ai --print`) to send TheGitAI a single coding request from a
shell script, scheduled job, or CI. It works without a terminal. Sign in with `ai login` in a
terminal as the user that will run the job, then run from the project directory.
If the credentials are missing or expired, sign in again before retrying.

## Capture the answer

Pass the prompt as one quoted argument. The final answer goes to stdout, and
progress and diagnostics go to stderr. One-shot runs are ephemeral. Redirect
both streams to keep a record. For example:

```bash
ai -p "Summarize the last three commits" --yes > summary.md 2> run.log
```

For a prompt read from a file, use `ai --print="$(cat task.md)"`. The equals
form also works when the prompt is literally a CLI flag.

A successful turn returns exit status 0. Invalid arguments, authentication
failures, turn errors, and interruptions return nonzero. SIGINT returns 130
and SIGTERM returns 143. The exit status describes the CLI turn. When your job
needs to enforce a test suite's own exit code, run that suite directly.

## Choose permissions

Without `--yes`, the run stops at the first shell command, file edit, or other
action that requires approval.
Use `--yes` with requests you trust to run unattended. For example:

```bash
ai --print "Run the tests and summarize any failures" --yes
```

Use an interactive session if the request needs you to answer a question or
grant permission in person. A one-shot run can use background jobs while it
works. When the run exits, the CLI reports and stops any jobs it started that
are still running.

## Choose the model and effort for a run

Both are optional. For example:

```bash
ai -p "Review the current diff for regressions" --yes --model "GPT-6.2 Sol" --effort deep
```

`--model` accepts a public numeric ID or model name from `/model`, including
Auto names like `Cost Efficient`. `--effort` accepts `default`, `low`,
`balanced`, or `deep`. Auto presets choose their own effort. Omit the flags to
use your saved defaults. Pass `--effort default` to use the model's recommended
effort for this run.

Both flags also work when you start an interactive session. The model and
effort selections in a process started with these flags stay in that process.
See the [CLI reference](../reference/cli-reference.md).
