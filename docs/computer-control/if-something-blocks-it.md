# If Something Blocks Computer Control

Also at [thegit.ai/docs/computer-control/if-something-blocks-it](https://thegit.ai/docs/computer-control/if-something-blocks-it)

TheGitAI stops and tells you exactly what to do. You do not need to work it out yourself.

| What is in the way | What to do |
| --- | --- |
| It is not installed | Run the [install command](overview.md#install), then start a new TheGitAI session. |
| Your screen is locked | Unlock it and ask again. On Linux, background mode works while it is locked. |
| GNOME has not loaded the extension | Log out and back in once, or restart if that does not load it. Background mode works without it. |
| A macOS permission is missing | Switch it on in the System Settings page TheGitAI opened, then ask again. |
| Xephyr is missing on an X11 desktop | Install Xephyr or Xvfb with your package manager, for example `sudo apt install xserver-xephyr`. |
| Your desktop is not covered yet | Everything else in TheGitAI still works. [Tell us which desktop you use](https://thegit.ai/report) and we will add it. |

## Limits

Some apps ignore background input. On X11 desktops, copying and pasting between your desktop and TheGitAI's background screen does not work yet. Background apps can also have their own restrictions on input and screen capture.

On macOS, some background apps can take focus or ignore gestures. Hovering requires control on your screen.
