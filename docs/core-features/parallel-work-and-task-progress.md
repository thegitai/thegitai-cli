# Parallel Work & Task Progress

Also at [thegit.ai/docs/core-features/parallel-work-and-task-progress](https://thegit.ai/docs/core-features/parallel-work-and-task-progress)

TheGitAI can move several safe parts of a task forward without hiding what it is
doing. Parallel tool execution shortens research rounds, progress updates and the
task list keep the larger job legible, and the busy composer lets you queue what
should happen next.

## Parallel tool calls

When the model requests several independent read-only operations in one round,
TheGitAI can execute up to six of them concurrently. Parallel-safe work includes:

- Reading source files and supported documents.
- Searching or listing files and directories.
- Exact and natural-language code search.
- Symbol, hover, and signature lookups.
- Public web searches and page fetches.

Results are recorded in the original call order even if a later call finishes
first. Duplicate web requests in the same turn are deduplicated.

Operations that mutate state remain serial. File edits, shell commands,
diagnostics, background-job control, undo, and checkpoint restore form a barrier
between parallel groups. This keeps approval prompts and repository changes
predictable.

## Progress updates

While it works, the agent keeps you posted in plain language. It starts with how
it will approach the request, then gathers related evidence before sharing
conclusions that matter to the overall task. Updates explain what changed, why
it matters, and how it affects the approach. Routine operations and recoverable
errors do not each need narration.

During extended work, the agent can explain what remains unresolved and why
it is continuing. Important blockers and changes are surfaced promptly. The
substance determines the length and timing, rather than a fixed update schedule.

In the CLI, the reads and searches after each update fold into one line, and
each command gets a line of its own:

```text
● The window bound is off by one, so the last row is dropped. Fixing it
  and re-running the tests.
  Read 2 files
  $ npm test -- pager
```

Updates stay in the conversation after the answer, in the CLI and the desktop
app, so you can scroll back and see how it got there. File edits keep their own
diff rows. While it works, the CLI also previews the latest steps and the output
of the command that is running.

In the desktop app, the latest update keeps its tool rows open while the agent
works, inside a compact scrolling area that keeps long command lists from
pushing the update out of view. New steps follow automatically unless you scroll
up in that list. When the next update arrives, the previous group folds into one line,
even if it contains only one step. Select that line to expand the tools again
in the same bounded area. Opening command output gives it more room while
keeping the list scrollable.
After the answer, all groups are folded and the updates stay visible under
"Worked for ...". A turn without updates keeps a single collapsed work row.

## Visible task progress

For a multi-step request, the agent can publish a session-local task list. Each
item is one of:

- **Pending** - not started yet.
- **In progress** - the current active step.
- **Completed** - finished.

Only one item is active at a time. The current list is replayed to the agent as
the turn continues, which helps it reconcile progress instead of abandoning an
old plan after context has been compacted. Updates appear in the live working
area, and the final readable snapshot remains in the transcript.

The list belongs to the prompt that created it. A new request starts a new task,
and `/new` starts a separate conversation with a fresh active list while the
previous session remains saved.

## Queue your next message

The composer stays available while the agent is busy. Type a follow-up and press
**Enter** to queue it. TheGitAI holds one queued message and submits it
automatically after the current turn finishes.

While a message is queued:

- Press **↑** with an empty composer to recall it for editing.
- Press **Enter** again to replace or re-queue the edited message.
- Press **Esc** to cancel only the queued message while the current turn keeps
  running.

If you cancel the active turn, the queued message is recalled instead of being
submitted unexpectedly. Queued messages can include pasted text and image
attachments.

## Combine all three

A request such as this uses the features together:

```text
Trace the checkout failure, fix it, run the focused tests, then start the app
and verify the route still works.
```

The agent can map the work into visible steps, inspect independent files in
parallel, and launch the app as a [background job](background-jobs.md).
While it works, you can queue “review the final diff for unrelated changes” as
the next prompt.
