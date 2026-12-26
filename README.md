# RANDSUM for Claude Code

The [RANDSUM](https://randsum.dev) plugin for Claude Code: dice rolling, odds
and game specs in [RANDSUM Dice Notation](https://notation.randsum.dev/), plus
a `/roll` command.

```
/plugin marketplace add RANDSUM/claude-plugin
/plugin install randsum@randsum
```

What it does, what it connects to and its privacy terms are in
[`plugins/randsum/README.md`](./plugins/randsum/README.md). Maintainer notes
are in [`AGENTS.md`](./AGENTS.md).

The dice engine is [`@randsum/roller`](https://github.com/RANDSUM/randsum),
which the hosted RANDSUM server at `api.randsum.dev` runs; the plugin itself
holds no code.
