# Update and Remove TheGitAI Desktop

Also on the website: [Update and Remove TheGitAI Desktop](https://thegit.ai/docs/desktop/update-and-remove)

## Update

- **macOS and Linux:** quit TheGitAI, then run the install command again.
- **Windows:** the Microsoft Store updates it. If you installed TheGitAI with
  [TheGitAI-Setup.exe](https://thegit.ai/desktop/TheGitAI-Setup.exe) instead,
  open Settings, then Account, and select **Check for updates**.

## Remove

- **macOS:** delete TheGitAI from Applications.
- **Windows:** Settings, then Apps, then TheGitAI, then Uninstall. Your
  sign-in, chats and personal skills stay in `%USERPROFILE%\.thegitai`, which
  the `ai` command also uses; delete that folder to remove them. An older
  version of the app or of `ai` may have left files in
  `%LOCALAPPDATA%\thegitai`; delete everything there except the `computer`
  folder, which is [Computer Control](../computer-control/set-up-on-windows.md).
- **Linux:** delete `~/.local/share/thegitai-desktop`,
  `~/.local/bin/thegitai-desktop` and
  `~/.local/share/applications/com.thegitai.desktop.desktop`.
