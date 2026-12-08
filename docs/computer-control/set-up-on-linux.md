# Set Up Computer Control on Linux

Also at [thegit.ai/docs/computer-control/set-up-on-linux](https://thegit.ai/docs/computer-control/set-up-on-linux)

Run this in a terminal inside your desktop session:

```bash
curl -fsSL https://thegit.ai/computer/install | bash
```

Then start a new TheGitAI session. If TheGitAI cannot use apps on your desktop yet, it tells you, and everything else keeps working. [Tell us which desktop you use](https://thegit.ai/report) and we will add it.

## GNOME

Background mode works right away.

To let TheGitAI work on your own screen, log out and back in once, so GNOME loads its extension. Restart if that does not load it.

## KDE Plasma

Both modes work right after the install, with no extension and no logout. The small window that shows the background screen needs GTK 4. If TheGitAI says it cannot open, install `gtk4` with your package manager.

## X11 desktops

Working in the background needs Xephyr or Xvfb, and a window manager, which most X11 desktops already have. If TheGitAI says one is missing, install it with your package manager, for example:

```bash
sudo apt install xserver-xephyr openbox
```

## Remove it

```bash
gnome-extensions disable thegitai-computer@thegit.ai
rm -rf ~/.local/share/thegitai/computer ~/.local/share/gnome-shell/extensions/thegitai-computer@thegit.ai
```

The first line is only needed on GNOME.
