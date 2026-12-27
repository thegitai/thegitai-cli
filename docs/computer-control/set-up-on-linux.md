# Computer use on Linux with TheGitAI (Wayland and X11)

Also on the website: [Computer use on Linux with TheGitAI (Wayland and X11)](https://thegit.ai/docs/computer-control/set-up-on-linux)

TheGitAI is an AI coding agent with computer use on Linux. Through vision, it opens native apps, reads their windows, clicks and types just like you do. With the Computer Control helper installed, you can ask the CLI or desktop app to fix a bug, launch your project and check the fix through the same menus your users see.

Comparing agents? See [whether Codex or Claude computer use works on Linux](https://thegit.ai/blog/does-codex-or-claude-computer-use-work-on-linux).

## Can I keep using my computer?

Yes. Choose **Allow in the background** to give TheGitAI a separate desktop. You can watch the preview or minimize it while you keep typing. Choose **Allow on my screen** when you need it to work in a window you already have open. Press **Esc** to stop on-screen control.

[Watch TheGitAI use FreeCAD in the background](https://www.youtube.com/watch?v=2K3klt4DNYc&t=13s). In this GNOME Wayland example, the agent builds a turbine rotor through the FreeCAD interface while the user switches windows on the main desktop.

## Set up Computer Control

Computer Control is optional. Install it only if you want TheGitAI to use the apps on your computer.

[Install the CLI or desktop app](https://thegit.ai/download) first. Open a terminal on your Linux desktop and run the helper installer.

```bash
curl -fsSL https://thegit.ai/computer/install | bash
```

Then ask again in the same chat. If you're unsure which row applies, check the desktop and session type in your system settings.

| Linux desktop | On your screen | In the background |
| --- | --- | --- |
| GNOME on Wayland | Log out and back in once to load the extension. Restart if needed. | Ready after installation. |
| KDE Plasma on Wayland | Ready without logging out. | Ready after installation. The preview window needs GTK 4. |
| X11 desktops | Use your current desktop. | Requires Xephyr or Xvfb and a window manager. |

If the KDE preview won't open, install GTK 4 with your package manager.

If TheGitAI reports missing X11 tools on Ubuntu or Debian, install Xephyr and the Openbox window manager.

```bash
sudo apt install xserver-xephyr openbox
```

## Check that background control works

With a desktop calculator installed and closed, try this request in the CLI or desktop app.

> Open Calculator on your background screen. Click the buttons for 17 × 23, then click equals. Leave the result visible so I can check it.

Choose **Allow in the background**. While the agent clicks, type in an editor on your own desktop. Look for **391** in the calculator preview and check that your typing stayed in the editor.

Some apps ignore background input. On X11, TheGitAI can't copy and paste between the two screens. See [screen modes and permissions](your-screen-or-the-background.md) and [troubleshooting](if-something-blocks-it.md). If your desktop is unsupported, [tell us which one you use](https://thegit.ai/report).

## Remove it

```bash
gnome-extensions disable thegitai-computer@thegit.ai
rm -rf ~/.local/share/thegitai/computer ~/.local/share/gnome-shell/extensions/thegitai-computer@thegit.ai
```

The first line is only needed on GNOME.
