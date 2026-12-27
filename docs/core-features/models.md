# Models in TheGitAI

Also on the website: [Models in TheGitAI](https://thegit.ai/docs/core-features/models)

TheGitAI's model picker is a curated frontier coding shortlist spanning models from
OpenAI, Anthropic, Google, xAI, DeepSeek, Moonshot AI, Z.ai, MiniMax, and
Thinking Machines. Each
entry is selected for serious coding work, with complementary tradeoffs in speed,
depth, and cost.
Only one model is active at a time, and you can switch freely mid-session
without clearing your conversation.

Compare them all by intelligence, speed and cost on the [models page](https://thegit.ai/models).

## Auto

Auto picks for you, and new installs on a paid plan start on it:

- **Auto (Cost Efficient)** - picks the best model for each task while using allowance efficiently.
- **Auto (Fastest)** - prioritizes speed while maintaining reliable coding performance.
- **Auto (Most Intelligent)** - for difficult coding tasks where quality matters more than speed or cost.

## Switch models

In the CLI, `/model` lists the models and lets you pick one, and `/model <id>` switches directly. In the desktop app, use the model picker under the message box, which also lets you choose how hard it should think.

## How hard it thinks

Each model has an effort setting. **Low** answers fastest, **Balanced** thinks more, and **Deep** thinks longest on hard problems and uses the most of your allowance. **Default** uses the setting we recommend for that model. Auto chooses its own.

In the CLI, open `/model`, pick a model with ↑ and ↓, and change its effort with ← and →; Enter saves the choice for this project. In the desktop app, choose it in the model picker under the message box.

Use `--model <id|name>` and `--effort <level>` to override the defaults for
one CLI process. See [Run the CLI from a script](../cli/scripting.md).

## Plans

Every paid plan includes every model and the three Auto options above. Without a plan, an account runs on **Auto**, which picks one model for each session; the other rows show as needing a paid plan. See [pricing](https://thegit.ai/pricing).
