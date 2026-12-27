# Documents, Images & Web

Also on the website: [Documents, Images & Web](https://thegit.ai/docs/core-features/documents-images-and-web)

TheGitAI can bring specifications, spreadsheets, screenshots, diagrams, and
current public information into the same session as your source code.

## Documents

TheGitAI reads and edits PDF, Excel and Word files:

| Format | Read | Edit |
|--------|------|------|
| PDF | Yes, with bounded page ranges | Yes: change text, fill in forms, merge or remove pages, add page numbers |
| Excel (XLSX) | Yes, including workbook sheets | Yes: values, rows, formulas, charts and formatting |
| Word (DOCX) | Yes, with bounded paragraph ranges | Yes: text, tables, sections and formatting |

For PDF and Excel files, and for bigger Word changes, TheGitAI runs a script on
your computer. In Default mode it asks you first. To keep the original, ask
TheGitAI to save the result as a new file.

Normal source, text, Markdown, JSON, YAML, and configuration files use the
regular file tools rather than the document reader.

### Text changes in Word documents

For text changes, TheGitAI replaces the visible text and keeps the rest of the
document as it is. It can match text in paragraphs and tables, apply several
replacements in one operation, and write either to the original path or a
separate output path.

Before writing, the agent can validate the requested matches without changing
the file. The terminal shows a preview for approval, and the result reports each
replacement so partial matches can be corrected precisely. DOCX writes are also
captured by the assistant edit journal and checkpoint system.

> [!TIP]
> Tell the agent exactly which document to use: “Read `requirements.pdf`, compare
> it with the current API, and update `implementation-plan.docx` where the old
> endpoint names appear.”

## Images and screenshots

Attach an image by pasting it from the clipboard or by typing its path in the
prompt. Paths with spaces may be quoted. The terminal replaces detected image
paths with stable markers such as `[Image #1]` so you can refer to each image
unambiguously.

Supported formats are PNG, JPEG, GIF, and WebP. A message can contain up to five
images, with a 10 MB limit per image and 20 MB in total.

Vision-capable models receive the image with your prompt. TheGitAI can use images
to:

- Inspect a UI screenshot or error dialog.
- Read visible labels, controls, and layout.
- Compare an implementation with a reference image.
- Understand diagrams and other visual task context.

The exact clipboard shortcut is shown in the terminal footer for your platform.
On systems where clipboard image access needs a helper, the terminal explains
which local utility to install.

## Image generation

Ask the agent to create an image when you need an icon, mockup, illustration,
banner, or other visual asset. The agent saves a PNG under TheGitAI's local
state directory on your machine (for example `~/.local/state/thegitai/generated_images/`
on Linux) and reports the file path. Each successful generation is billed as a
metered usage charge on your account. Without a plan, one message can generate at most
five images; paid plans have no limit per message.
Older generated files are cleaned up after about 30 days. Image generation is
not available in Plan mode.

You can ask for a specific aspect ratio: 1:1, 4:3, 3:4, 16:9 or 9:16.

## Web search

The agent can search the public web when a task needs current or external
information. Search results include titles, URLs, and snippets. Independent
searches may run in parallel with other read-only research.

## Web fetch

The fetch tool retrieves one public HTTP or HTTPS URL and converts the useful
page content to Markdown. It reports coverage, visible inventories or listings,
and truncation details rather than silently pretending a partial extraction was
complete. Large pages include continuation information so the agent can read the
next bounded section.

For safety, the managed fetch tool rejects localhost, private IP ranges, and
internal network destinations. When the task is explicitly about a local dev
server, the agent uses an approved local shell command instead.

## Source quality still matters

Web results and extracted document text are evidence, not guaranteed truth. Ask
the agent to compare multiple sources, inspect the primary documentation, or
state what remains uncertain when accuracy is important.
