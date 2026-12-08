# Set Up Computer Control on Windows

Also at [thegit.ai/docs/computer-control/set-up-on-windows](https://thegit.ai/docs/computer-control/set-up-on-windows)

Run this in PowerShell:

```powershell
curl.exe -fLO https://thegit.ai/computer/TheGitAI-Computer-Setup.exe; .\TheGitAI-Computer-Setup.exe
```

It works on Windows 11 Home and Pro, 64-bit. When it says it is installed, start a new TheGitAI session.

## How it works on Windows

TheGitAI works on your screen: it moves your pointer and types, with a glow and a banner while it is in control. Press **Esc** anytime to take over. Windows has no background screen.

## Remove it

```powershell
Remove-Item -Recurse "$env:LOCALAPPDATA\thegitai\computer"
```
