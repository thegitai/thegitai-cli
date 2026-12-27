# UI Testing with TheGitAI for Web and Desktop Apps

Also on the website: [UI Testing with TheGitAI for Web and Desktop Apps](https://thegit.ai/docs/core-features/ui-testing)

Open your project in TheGitAI Desktop, or run `ai` in your project directory to start TheGitAI in your terminal. Tell TheGitAI what to click and what you expect to see. It can reproduce the bug, fix the code and repeat the same steps in one chat.

## Test a local web app

TheGitAI can use the browser tests already in your project. No tests yet? Ask TheGitAI to set them up. You don't need the Chrome extension to check a local page.

For example, ask:

> Open the local signup page at 375 px wide. The right edge of the Create account button gets cut off. Show me a screenshot, fix the layout and take another screenshot at the same width.

## Test a signed-in flow in Chrome

When a test needs your existing Chrome session, use [Browser Control](../browser-control/overview.md) with [TheGitAI's Chrome extension](../browser-control/install-the-extension.md). Choose the profile where you're already signed in.

For example, ask:

> In my signed-in Chrome, open the dashboard, filter the list to open issues and refresh the page. Check that the filter stays selected and every issue shown is open.

## Test a desktop app

To click and type in native apps on Linux, macOS or Windows, [install the Computer Control helper](../computer-control/overview.md#install). On Linux and macOS, choose **Allow in the background** to keep using your own screen while TheGitAI tests the app.

For example, ask:

> Build the desktop app, open Settings and switch to dark mode. Quit and reopen the app. If it starts in light mode, fix the saved setting and repeat the test.

## Catch the same bug next time

A signup test can pass even when part of the button is hidden. Ask TheGitAI to add a visual regression test for the layout, so the same bug is caught next time.

For example, ask:

> Add a test that checks the entire Create account button fits inside the signup form at 375 px. Show me that it fails on the old layout and passes with the fix.
