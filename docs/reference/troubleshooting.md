# Troubleshooting

Also at [thegit.ai/docs/reference/troubleshooting](https://thegit.ai/docs/reference/troubleshooting)

Most issues come down to auth or account state. Here's where to start.

| Symptom | Fix |
|---------|-----|
| **"Not signed in"** | Run `ai` - it shows the sign-in screen and then starts your session. |
| **Auth or permission errors** | Run `ai whoami` to confirm the signed-in account. |
| **Usage or quota errors** | Run `ai --usage` to check your remaining usage and reset time. |
| **Signed in with the wrong account** | Run `/logout` (or `ai logout`), then `ai`, and sign in as the intended account. `ai login` no longer re-prompts while signed in, so signing out is how you switch. |
| **"Too many wrong passwords"** | After 5 wrong passwords in a row, sign-in is blocked for 30 minutes, and after 10 for an hour. After 15 it stays blocked until you reset your password or contact `support@thegit.ai`. Resetting your password lifts any of these blocks, and a successful sign-in starts the count again. You get an email when this happens and after every sign-in. |
| **Local session was used with a different sign-in** | The session and its history are still yours and remain on this computer. To continue it, sign in with the TheGitAI account you used for that session or start a new session. Contact `support@thegit.ai` for an accidental duplicate account. |
| **`stdin` or `stdout` is not a terminal** | Open `ai` in a terminal for an interactive session, or use [`ai -p "<request>"`](../cli/scripting.md) for a script or redirected output. |

## Anything else

Re-run the command, then file the printed error message with `/report` - it
opens the [private report form](https://thegit.ai/report) in your browser. Sign
in with your TheGitAI account and describe what happened; you can attach up to
four screenshots. There is **no client-side debug mode by design** - the printed
error is the source of truth for what went wrong.

> [!TIP]
> When in doubt, `ai whoami` followed by `ai --usage` answers most "why isn't this
> working" questions in two commands.
