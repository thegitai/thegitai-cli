# Voice dictation

Also at [thegit.ai/docs/basics/voice-dictation](https://thegit.ai/docs/basics/voice-dictation)

Talk to TheGitAI instead of typing. Your words appear in the message box as you speak, and nothing is sent until you press **Enter**.

Using the desktop app? See [Voice dictation in TheGitAI Desktop](../desktop/voice-dictation.md).

## Turn it on

Run `/voice`. It stays on between sessions until you run `/voice off`. When you turn it on, your computer may ask whether your terminal can use the microphone; after that, the microphone is used only while you record.

## Talk

- **Hold Space** to talk and let go to stop. A quick tap still types a space.
- `/voice tap` switches to tapping: tap **Space** in an empty message box to start, and tap it again to stop. `/voice hold` switches back.
- While you record, the line above the message box shows a timer and your voice level. **Esc** or **Ctrl+C** throws the recording away.
- When you stop, the text is cleaned up and lands at the cursor. A recording stops on its own after two minutes, and in tap mode after 15 seconds of silence.

## Change the key

Set `pushToTalk` in `/keybindings`, for example `{ "pushToTalk": "Ctrl+K" }`. It takes one key: Space, or Ctrl or Alt with a letter. See [Keyboard and mouse](keyboard-and-mouse.md#customize-cli-shortcuts).

## Languages and code words

It detects the language you speak, and it writes code words such as file paths, `camelCase` names and command flags the way you would type them. Your project and branch names help it recognize your own words.

## If it doesn't hear you

- **macOS:** allow your terminal app in System Settings > Privacy & Security > Microphone, then restart the terminal.
- **Windows:** turn on Settings > Privacy & security > Microphone > Let desktop apps access your microphone.
- **Linux:** the CLI records with `pw-record` or `arecord`. If neither is installed, install `alsa-utils`, for example `sudo apt install alsa-utils`.
- Dictation needs a microphone on the computer in front of you, so it doesn't work over SSH.

## Privacy and usage

TheGitAI never stores your recordings or their text. Each recording counts toward your plan's usage, like a request.
