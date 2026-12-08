# Your Screen or the Background

Also at [thegit.ai/docs/computer-control/your-screen-or-the-background](https://thegit.ai/docs/computer-control/your-screen-or-the-background)

## Where it works

On Windows, TheGitAI works on your screen only.

**Allow in the background** gives TheGitAI a separate screen on Linux and macOS. You can watch it in a small window while your own mouse and keyboard remain available. The agent opens the applications it needs on its screen.

On Linux, apps that only run on X11 open there too. On GNOME, X11 desktops and macOS, the window moves as smoothly as your slowest monitor.

Keep using your own apps while it works. You can click, type, switch windows or minimize the preview without redirecting the agent's input away from its screen.

The background screen takes your own clicks and typing only while the agent is not using it. It locks when the agent starts acting there during a request and unlocks when that request ends, so a request that never touches the screen leaves it to you.

**Allow on my screen** lets the agent work in front of you. A banner and glow show when it is in control. Press **Esc** to stop it.

## Choose how long to allow it

The permission prompt offers five choices:

| Choice | What it allows |
| --- | --- |
| Allow in the background | Use a separate background screen for this turn. |
| Allow on my screen | Use your visible desktop for this turn. |
| Allow in the background for this session | Keep the background choice for later turns in the same session. |
| Allow on my screen for this session | Keep the on-screen choice for later turns in the same session. |
| Deny | Do not allow computer control for this turn. |

On GNOME, log out and back in once after installing before choosing **Allow on my screen**; the prompt reminds you until you do.

To switch screens later in a session, ask for it: the agent asks you again.

## Pause, Resume and Stop

While the agent works there, the window shows three buttons:

- **Pause**: the agent waits while you use its screen, for example to sign in. On macOS, use **Move to my desktop** while it waits.
- **Resume**: the agent looks at its screen again and carries on.
- **Stop**: the agent stops working on that screen for this request and tells you what it did.

## Move apps to your desktop on KDE Plasma

Press **Move to my desktop** in **TheGitAI's screen** to bring its Qt apps to your own desktop as they are, with their windows and unsaved work. Closing that window moves them too.

GTK, Electron and browser apps cannot move. They stay on that screen and close with it, and the close prompt names them, so save first.

## Continue the work yourself on GNOME Wayland

When the agent finishes or you stop it, you can interact with the apps inside **TheGitAI's screen**. Keep that preview open if you want to continue working there, especially when the document has not been saved.

The background screen is a separate GNOME desktop session with its own compositor, not another monitor on your main desktop. A running app window cannot be moved from that session into your main GNOME Wayland desktop. Moving a window between monitors does not cross that boundary, and changing the permission choice does not transfer an existing window.

To continue on your main desktop:

1. Save the document from the app in the background screen to a location your own desktop can access.
2. Confirm the save succeeded before closing the app or preview.
3. Open the saved document in the app on your main desktop. Ask for **Allow on my screen** if you want the agent to help there.

This reopens the saved document in another app instance. Unsaved edits, undo history and other in-memory app state do not move with it. Do not close or restart the background desktop to try to force a window handoff.
