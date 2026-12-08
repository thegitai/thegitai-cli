# Undo and Restore

Also at [thegit.ai/docs/core-features/undo-and-restore](https://thegit.ai/docs/core-features/undo-and-restore)

Assistant edits are recorded in a session edit journal. TheGitAI can:

- Preview or undo the last assistant edit.
- Undo the assistant edits from the last turn.
- Undo the latest assistant edit to one file.
- List prompt checkpoints and restore all or selected files.
- Refuse an unsafe undo when a file has changed since the recorded edit.

Recovery is requested in conversation - ask for the undo or restore you want.
There is no separate command to memorise.

Checkpoint restore is conflict-aware and atomic. Binary snapshots make recovery
safe for DOCX edits as well as normal text files.
