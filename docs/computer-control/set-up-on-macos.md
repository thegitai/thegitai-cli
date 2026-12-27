# Set Up Computer Control on macOS

Also on the website: [Set Up Computer Control on macOS](https://thegit.ai/docs/computer-control/set-up-on-macos)

Computer Control is optional. Install it only if you want TheGitAI to use the apps on your computer.

Run this in Terminal:

```bash
curl -fsSL https://thegit.ai/computer/install | bash
```

It works on Apple Silicon and Intel.

## Allow two permissions

A window opens when the install finishes. Allow both, then ask again in the same chat:

- **Accessibility**, to read and control apps.
- **Screen Recording**, to show their screens to you and the model.

If you miss this, TheGitAI opens the right System Settings page the first time it needs a permission, and tells you what to do.

## Remove it

```bash
rm -rf ~/.local/share/thegitai/computer
tccutil reset All ai.thegitai.computer-control
```
