# MCP Servers in TheGitAI

Also on the website: [MCP Servers in TheGitAI](https://thegit.ai/docs/core-features/mcp-servers)

Connect external tools with the Model Context Protocol (MCP). TheGitAI supports
local **stdio** servers and remote **Streamable HTTP** servers through the
official MCP SDK.

**MCP servers are optional.** TheGitAI works without any. Add one only if you want
to connect a tool or service you already use.

The commands below are examples. They use two public servers, Context7 (library
documentation) and Playwright (a separate test browser), to show how it works. You
don't need either one. Put your own server's name and address in their place:

```bash
# Example: add a remote server
ai mcp add --transport http context7 https://mcp.context7.com/mcp

# Example: add a local server
ai mcp add playwright -- npx -y @playwright/mcp@latest --headless --isolated

# See, check, turn off, turn on or remove a server you added
ai mcp list
ai mcp get context7
ai mcp disable playwright
ai mcp enable playwright
ai mcp remove playwright
```

Inside a chat, run **`/mcp`** to connect and see each server's status and tools.
Configured tools are connected in parallel and made available to the active
model. Tool lists are cached for one minute and refreshed when the server reports
a change. Failed connections wait one minute before retrying; `/mcp` retries
immediately, and a check you cancel is retried on the next turn. Ask normally, or name the server when you want it used - for
example, “Use Context7 to check the current API for this library.” Configuration
changes apply on the next turn or `/mcp`; they do not change an in-flight turn.
`ai mcp list` shows configuration without starting servers. `get` shows metadata
without printing URLs, arguments, or credential values.

If your server needs a key or a sign-in token, use headers or explicitly pass
environment variables. For example:

```bash
# Example: a server that needs an API key. Set the key in your environment first.
# Single quotes keep the placeholder in the config instead of saving the key itself.
ai mcp add --transport http docs https://mcp.context7.com/mcp \
  --header 'Authorization: Bearer ${CONTEXT7_API_KEY}'

ai mcp add --env SERVICE_TOKEN='${SERVICE_TOKEN}' local-tools -- my-mcp-server
```

The short flags `-t`, `-e` and `-H` mean `--transport`, `--env` and `--header`.
`-s user` / `--scope user` is accepted; project and local scopes are unavailable.

Values support `${VARIABLE}` and `${VARIABLE:-default}` expansion when connecting.
Missing variables produce a visible connection error. Local servers inherit a
small standard environment (such as PATH and HOME); explicitly pass service
credentials with `--env`. A local server starts in the current repository.

If a server's own instructions give you JSON, you can paste it. For example:

```bash
ai mcp add-json docs '{"type":"http","url":"https://mcp.context7.com/mcp"}'
ai mcp add-json local-tools '{"command":"my-mcp-server","args":[],"env":{}}'
```

Configuration is saved for your user on this machine, in `mcp.json` under the
TheGitAI state directory. `ai mcp list` prints the exact path. On Linux and macOS,
the default is `~/.local/state/thegitai/mcp.json` (or under `XDG_STATE_HOME`);
on Windows it is `%USERPROFILE%\.thegitai\mcp.json`. The file uses an
`mcpServers` object keyed by server name; each
entry accepts `disabled` and an optional `timeout` in milliseconds (1,000–300,000,
default 60,000). The CLI does not load project `.mcp.json` files.

**Approvals and limits:** Default mode asks before each MCP call; you can approve
one call or allow that specific server/tool for the session. `/new` clears these
grants. Bypass mode approves MCP calls automatically. Plan mode blocks MCP calls,
including tools a server labels read-only. Adding a local server authorizes
starting its configured program; only add servers you trust. MCP servers can
access files or external services using their own permissions, and their changes
are not covered by TheGitAI's file-edit undo.

Server credentials and connection settings stay on your machine. Discovered tool
names, descriptions and schemas, call arguments, and results are used for your
model requests. Text, structured results, and images are supported. Audio and
binary resources are reported as unsupported. Timeouts or disconnects can leave
an action's outcome unknown; TheGitAI does not automatically repeat MCP calls.

This release supports MCP **tools**, up to 128 tools / 100 KiB of definitions per
turn (about 25,600 estimated tokens). Tool descriptions can contain up to 4,096
characters. Servers are admitted in configuration order; a server exceeding a
limit is shown as unavailable in `/mcp` while chat continues with the other tools.
Invalid server entries are shown individually and can be disabled or removed with
`ai mcp`. Invalid JSON disables MCP tools for the turn and is shown by `/mcp`;
repair the file before using configuration commands.

MCP results share a 25,000 estimated-token limit across text and structured
content, enough for a typical browser page snapshot to arrive whole. Larger
results keep the start and end of their long text blocks, mark the omitted
middle and report the original size, so the agent can request a narrower query;
short blocks stay whole. Duplicate JSON text accompanying a structured result is
included once.

The SDK client runtime is bundled with the CLI at reviewed versions; installing
MCP support adds no runtime npm dependencies.

Browser-based OAuth login, standalone MCP resources/prompts, older SSE-only
servers, and plugin installation are not included. A server you add can have its own
requirements, such as an API key, usage limits or an installed browser.

Run `ai mcp --help` for the command reference.
