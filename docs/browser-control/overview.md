# Let an AI Agent Control Your Browser

Also on the website: [Let an AI Agent Control Your Browser](https://thegit.ai/docs/browser-control/overview)

[![TheGitAI Browser Control](https://img.youtube.com/vi/yFbGC5r9WbY/maxresdefault.jpg)](https://youtu.be/yFbGC5r9WbY)

**Browser Control** lets the agent work in your own Chrome. The official **TheGitAI Chrome extension** connects both the CLI and the desktop app directly to the Chrome browser you already have open, signed in as you. Operate cloud consoles, verify authenticated app flows, inspect admin dashboards, or extract structured data from sites with no export button - all scoped to an isolated tab group with no separate browser profile or credential export required.

## What this is not

It is not mainly a front-end debugger.

Checking how a page you just built renders is the one browser task that needs
nothing special: the page is local, it has no session, and Playwright or a
headless script does it perfectly well. If that is the whole job, use one of
those.

What a headless script cannot do is work in a browser that is already yours.
No cookie jar to transplant, no credentials to hand to a tool, no screenshots
to paste in so the agent can see what you are looking at. That gap is the
reason this extension exists.

## Next

- [Install the extension](install-the-extension.md)
- [What to ask for](what-to-ask-for.md)
- [Staying in control](staying-in-control.md)
