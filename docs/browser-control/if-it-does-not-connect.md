# If Browser Control Does Not Connect

Also on the website: [If Browser Control Does Not Connect](https://thegit.ai/docs/browser-control/if-it-does-not-connect)

The popup tells you which half is missing. If it says TheGitAI is not installed
on this computer, neither the CLI nor the desktop app has been opened here yet.
Install either one and open it once. The CLI registers the local connection on every
interactive launch, and the desktop app every time it opens, so it repairs
itself.

When a browser request starts without a connection, TheGitAI waits up to 2.5
seconds for discovery before reporting a failure. This includes the first
browser request in a session as well as reconnects. A failed check does not
mean the extension is missing or disabled, and a later request checks again.
Open the TheGitAI icon in Chrome to check its connection status if the browser
remains unavailable.

After updating the CLI, exit and start a new `ai` process to load the fix.
Existing processes continue using the code they started with. If a connection
is replaced while an action is running, TheGitAI reports that its outcome is
unknown. Check the page before repeating the action; it is not replayed
automatically.

See [Troubleshooting](../reference/troubleshooting.md) if it persists.

> [!TIP]
> Return to a normal website tab before asking. Chrome does not allow any
> extension to control its own settings or extension pages, so a request made
> while `chrome://` is in front will have nothing to act on.
