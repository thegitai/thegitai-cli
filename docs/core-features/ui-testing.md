# AI UI Testing for Web and Desktop Apps

Also on the website: [AI UI Testing for Web and Desktop Apps](https://thegit.ai/docs/core-features/ui-testing)

TheGitAI can test your interface the way a person does. It starts your app, clicks through it, looks at the result, and fixes the code in the same chat.

## Choose what to use

| What you are testing | What to use | Set up |
| --- | --- | --- |
| A web page running locally | Playwright, a browser testing tool | Nothing to set up yourself. The agent uses the copy in your project, or can install one if you don't have it |
| A web app you have to sign in to | [Browser Control](../browser-control/overview.md) | [Install the Chrome extension](../browser-control/install-the-extension.md) |
| A desktop app on Linux, macOS or Windows | [Computer Control](../computer-control/overview.md), our computer use feature | [Install the helper](../computer-control/overview.md#install) |

## Describe the steps

Name each step and what should happen at the end.

> Start the app and sign up as a new user on a 375 px wide screen. Tell me every step that looks broken. Then fix the first one and run the same steps again.

> Build the desktop app, open Settings, switch the theme and restart it. Check that the theme was kept.

On Linux and macOS, choose **Allow in the background** to keep using your computer while it tests a desktop app.

## Keep the test

A check in chat runs once. To catch the same bug next time, ask for a permanent test:

> Add that signup flow to our Playwright suite and run it.

That test can pass while the button is cut off, because the signup still works. To catch how the page looks, ask for a visual regression test too:

> Add a Playwright screenshot test for the signup form at 375 px, so it fails if the button gets cut off again.

Playwright saves the first screenshot and [compares later runs with it](https://playwright.dev/docs/test-snapshots), so check that first one yourself. Take it on the same system your CI uses, because browsers draw pages slightly differently on each one.

Then run the suite in CI as usual. To have the agent look into a failure from CI, see [Run from a script](../cli/scripting.md).
