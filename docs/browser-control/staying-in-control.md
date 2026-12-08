# Staying in Control of the Browser

Also at [thegit.ai/docs/browser-control/staying-in-control](https://thegit.ai/docs/browser-control/staying-in-control)

| Boundary | How it works |
|---|---|
| Tab group | Each terminal session owns one Chrome tab group. A tab joins when you ask the agent to use it; dragging it out takes it back out of reach immediately. |
| Your other tabs | Never read. The agent is told how many you have open - never their titles, never their addresses. |
| Approval | TheGitAI asks before it first uses your Chrome in each session, in every mode, including Bypass. Default mode also asks before the agent uses each website. Plan mode lets it read pages without clicking, typing, or navigating. |
| Downloads | Paused the moment they start. The filename, size, and origin are surfaced, and nothing reaches your disk until you accept. |
| Chrome profiles | With more than one Chrome profile connected, TheGitAI asks you which one to use the first time it acts in the browser, listing them by the names they have in Chrome, such as "Work (Profile 3)", with the one you used last as the default. It stays in that profile for the conversation, including after you resume it, and asks again before switching. |
| Stop | **Stop**, **Resume**, and **Disable** live in the toolbar popup. Chrome also shows its own banner for as long as the agent is attached to a tab. |
| Credentials | It never types your passwords. Logins and CAPTCHAs are handed back to you. |

Exiting the CLI leaves your pages open. Another session cannot take tabs owned
by a live one.

> [!TIP]
> The same session that makes this useful is the one that makes it worth
> watching. A page can carry instructions written to be read by an agent rather
> than by you. Default mode asks before the agent uses a site for exactly this
> reason - start on sites you know, and read what it tells you it is about to do.
