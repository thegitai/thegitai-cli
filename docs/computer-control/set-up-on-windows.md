# Set Up Computer Control on Windows

Also on the website: [Set Up Computer Control on Windows](https://thegit.ai/docs/computer-control/set-up-on-windows)

Computer Control is optional. Install it only if you want TheGitAI to use the apps on your computer.

Run this in PowerShell:

```powershell
curl.exe -fLO https://thegit.ai/computer/TheGitAI-Computer-Setup.exe; .\TheGitAI-Computer-Setup.exe
```

It works on Windows 11 Home and Pro, 64-bit. When it says it is installed, press OK and ask again in the same chat.

## How it works on Windows

TheGitAI works on your screen: it moves your pointer and types, with a glow and a banner while it is in control. Press **Esc** anytime to take over. Windows has no background screen.

## Remove it

```powershell
Remove-Item -Recurse "$env:LOCALAPPDATA\thegitai\computer"
```
