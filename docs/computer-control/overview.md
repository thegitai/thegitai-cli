# Computer Use with TheGitAI on Linux, macOS and Windows

Also on the website: [Computer Use with TheGitAI on Linux, macOS and Windows](https://thegit.ai/docs/computer-control/overview)

[![TheGitAI Computer Control](https://img.youtube.com/vi/2K3klt4DNYc/maxresdefault.jpg)](https://youtu.be/2K3klt4DNYc)

TheGitAI is an AI agent that can control your computer. The feature is called **Computer Control**, and it brings computer use to **Linux (Wayland and X11), macOS, and Windows**, from both the CLI and the desktop app. Using vision and native OS input, the agent can inspect windows, click controls, type into desktop applications, and verify real UI workflows - either on your active screen or, on Linux and macOS, inside an isolated background session you can pause and take over anytime.

## Install

Computer Control is optional. Install it only if you want TheGitAI to use the apps on your computer.

On Linux or macOS, run:

```bash
curl -fsSL https://thegit.ai/computer/install | bash
```

On Windows, run this in PowerShell:

```powershell
curl.exe -fLO https://thegit.ai/computer/TheGitAI-Computer-Setup.exe; .\TheGitAI-Computer-Setup.exe
```

Then ask again in the same chat. You don't need a new session.

| Your computer | Next step |
| --- | --- |
| Linux | [Set up on Linux](set-up-on-linux.md). On GNOME, log out and back in once to let it work on your screen. |
| macOS | [Set up on macOS](set-up-on-macos.md). Allow two permissions. |
| Windows | [Set up on Windows](set-up-on-windows.md). It works on your screen. |

## Where it works

- **Allow in the background** (Linux and macOS): it works on a screen of its own, so your mouse and keyboard stay yours.
- **Allow on my screen:** it works in front of you on your real screen. Press **Esc** to stop it.

See [Your screen or the background](your-screen-or-the-background.md) for the five permission choices, and [If something blocks it](if-something-blocks-it.md) when it cannot start.
