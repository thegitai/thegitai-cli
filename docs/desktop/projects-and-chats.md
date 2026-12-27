# Projects and chats

Also at [thegit.ai/docs/desktop/projects-and-chats](https://thegit.ai/docs/desktop/projects-and-chats)

Choose **Open project** and select a folder. The project appears in the sidebar, with its conversations underneath. Choose **New chat** to start a conversation in the selected project.

Conversations under **Chats** are not tied to a project, so they have no IDE or Changes view. [Files they link to](files-and-changes.md) open beside the conversation.

You can return to a saved conversation from the project sidebar. The desktop app and CLI use the same account, and sessions are scoped to the project folder.

While the agent works, it posts short [progress updates](../core-features/parallel-work-and-task-progress.md#progress-updates) in the chat. The latest update keeps its tool rows open in a compact scrolling area, so long command lists leave room for the update. Scrolling up pauses automatic following within that list; when the next update arrives, the previous group folds into one expandable line. Expanded groups keep the same height limit. After the answer, all tool groups are folded and the updates stay in the chat.

Send a new instruction while the agent is working to steer the current turn, or queue a message for the next turn. Choose an approval mode in the composer to control what requires your permission.

See [Saved Sessions](../sessions/saved-sessions.md) and [Sessions and Modes](../basics/sessions-and-modes.md) for more.
