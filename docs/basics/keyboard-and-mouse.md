# Keyboard & Mouse

Also on the website: [Keyboard & Mouse](https://thegit.ai/docs/basics/keyboard-and-mouse)

TheGitAI's terminal UI (TUI) supports a handful of keyboard and mouse interactions to
make working in the transcript feel natural.

## Keyboard

| Shortcut | Action |
|----------|--------|
| **Enter** | Send a prompt, or queue one follow-up while the agent is busy. |
| **?** | On an empty composer, open the keyboard-and-mouse panel. Esc closes it. |
| **Shift+Tab** | Cycle Default → Bypass all permissions → Plan for the current session. Refused while the agent is working. |
| **↑** | Recall prompt history, or recall the queued follow-up for editing while busy. |
| **Esc** | Clear the composer; while busy, cancel the queued message first or cancel the active turn when no message is queued. |
| **PageUp / PageDown** | Scroll the transcript; the mouse wheel works too. |
| **Ctrl+End** | Go back to the bottom of the transcript. While you're scrolled up, the bottom row shows **↓ Back to Bottom (Ctrl + End)**. |
| **Ctrl+V** | Paste an image on macOS and Linux. |
| **Alt+V** | Paste an image on Windows. |

The **?** panel shows the correct image shortcut for the platform you are on;
`/help` lists it too. Each message supports up to five PNG, JPEG, GIF, or WebP
images.

In an approval prompt, use **↑/↓** to choose an option, **Enter** to confirm, or **Esc** to deny. **PageUp/PageDown** scroll a long preview.

## Customize CLI shortcuts

Run `/keybindings` to create `keybindings.json` and see where it is, then edit it in any editor. Saved changes apply right away, including in running sessions.

| Name | Action | Default |
|------|--------|---------|
| `cycleMode` | Cycle the agent mode | Shift+Tab |
| `pasteImage` | Paste an image | Ctrl+V (Alt+V and Ctrl+V on Windows) |
| `backgroundJobs` | Open background jobs | Ctrl+B |
| `notifications` | Turn desktop notifications on or off | Ctrl+G |
| `pushToTalk` | Hold to dictate, once `/voice` is on ([Voice dictation](voice-dictation.md)) | Space |

For example, this changes the keys for two actions:

```json
{ "cycleMode": "Ctrl+T", "backgroundJobs": ["Ctrl+B", "Alt+J"] }
```

New keys are Ctrl or Alt with a letter, except Ctrl+C, H, I, J and M, and each key can belong to one action. `pushToTalk` also accepts Space and takes one key. Every other key stays fixed. If a key isn't allowed, the CLI says why and keeps your previous keys. On macOS, Alt keys work only when your terminal sends Option as Meta.

## Mouse

| Interaction | Action |
|-------------|--------|
| **Drag-select** | Select transcript or footer text; it copies on mouse release. |
| **Left-click** a link | Open a rendered `http://` / `https://` link. |
| **Right-click** a link | Copy the rendered link. |
| **Click** a file link | Copy the file's full path. File links are underlined in the text color; web links are cyan. |
| **Right-click** the composer/footer | Paste clipboard text when no selection is active. |
| **Double-click** | Select (copy) a word. |
| **Triple-click** | Select (copy) a row. |

> [!TIP]
> Drag to highlight any part of the transcript and it's copied to your clipboard
> the moment you release - no extra keypress needed.

A highlight belongs to the text under it, not to the rows of your screen. Scroll
away and it travels with its own lines, out of view and back again; press **Esc**
to drop it. Changing the terminal's width rewraps the transcript and clears it.
