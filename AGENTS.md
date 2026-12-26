# AGENTS.md

The RANDSUM plugin for Claude Code, moved here from RANDSUM/randsum with its history. The root `.claude-plugin/marketplace.json` lists it; the plugin itself is [`plugins/randsum/`](./plugins/randsum). RANDSUM/randsum keeps a marketplace entry that points here, so people who added that marketplace keep getting updates.

`plugins/randsum/README.md` is user-facing: Anthropic's plugin directory shows it as the listing description, and the directory's security scan reads it as the plugin's disclosure of what it runs and connects to. Keep it to what a user gets, how to install it, what leaves their machine, privacy and support. Maintainer notes live here, outside the plugin folder, because people who install the plugin get only `plugins/randsum/`, and `claude plugin validate` warns on a `CLAUDE.md` inside it.

## The randsum plugin

- Four skills in `plugins/randsum/skills/`, each `<name>/SKILL.md` with YAML front matter (`name`, `description`) plus optional `references/` that Claude loads on demand.
- `plugins/randsum/.mcp.json` connects only the hosted MCP server at `https://api.randsum.dev/mcp` (RANDSUM/randsum's `apps/api`).
- `plugins/randsum/.claude-plugin/plugin.json` sets `version`, and Claude Code keeps installed users on it until it changes, so every change under `plugins/randsum/` bumps it (patch for fixes and wording, minor for new skills or commands). `bun run check:plugin-version` fails a PR that changes the plugin without a bump. It carries no directory listing fields (`icon`, `documentationUrl`, `supportUrl`, `privacyPolicyUrl`): the directory's scan warns on each one, and Jrvs chose a warning-free scan. The directory takes the docs, support and privacy links from the README instead, and finds `plugins/randsum/.claude-plugin/icon.png` (the RANDSUM pip-R logo at 1024 px, rendered from RANDSUM/randsum's `apps/site/public/brand/randsum-mark-knockout.svg`; the directory wants 512 to 2048 px) without an `icon` field. It reads that icon only on the first save or submission. The privacy policy is RANDSUM/randsum's `apps/site/src/content/docs/privacy.mdx`; when the plugin starts sending anything new, update both it and the README's disclosure.
- The marketplace entry carries a `relevance` block, so Claude Code can suggest the plugin when a session reads a `*.randsum.json` spec or a `package.json` that depends on `@randsum/roller`, `@randsum/games` or `@randsum/mcp`.
- The site lists every agent channel on randsum.dev/tools/agents, from RANDSUM/randsum's `apps/site/src/utils/agents.ts`. A new channel is one entry there plus its own doc page.

## The `/roll` mod

`plugins/randsum/hooks/` is a Claude Code mod: `hooks.json` names one hooks module, `register.ts`, which registers `/roll <notation>`. It rolls in Claude Code's hooks sandbox with no model turn, prints the result, pins it as the plugin's status line, and hands Claude a hidden note saying the user rolled it.

- The sandbox imports only files inside the plugin, so `roller.generated.js` is `roll()` from `@randsum/roller`, bundled unminified by `bun run plugin:roller` so the directory's scan can read it. It is built from roller's source at the release tag named in `package.json` (`randsum.roller`), since npm's build is minified. `bun run check:plugin-roller` (in `bun run check` and CI) fails when the bundle is stale, and CI's weekly run fails when npm has a newer roller: run `bun run plugin:roller -- <version>`, bump the plugin's version and commit both. `roller.generated.d.ts` is hand-written.
- `hooks.json` keeps an empty `hooks` object beside `modules` so Claude Code builds from before mods still read the file as valid.
- Hooks modules are early access. `claude plugin validate plugins/randsum` reports what the module hooks and calls; `claude plugin test plugins/randsum` runs `roll.test.ts` (set `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1` on builds where modules are off by default).

## Local work

Skills do not load just because you are working inside this repo. Load the working tree with `claude --plugin-dir plugins/randsum`.

## Evals

`bun run eval:plugin` checks that Claude uses the plugin as promised: it rolls a casual request with the tool, answers an odds question without rolling, and never makes up a number when the tool fails. The cases are in `evals/randsum-plugin/`, outside the plugin so that nobody installs them, and the dice tools are mocked. Run it by hand before you change a skill's wording. It spends your own Claude allowance, up to a fixed ceiling, so CI does not run it.

## Anthropic's directory

The plugin and the hosted MCP server are submitted separately at claude.ai/directory/manage: the plugin as a **Plugin bundle** with plugin path `plugins/randsum`, the server as an **MCP connector**. After the first listing, merges to `main` reach the directory automatically through its tracked-branch scan. Every file in `plugins/randsum/` must stay under 256 KiB and be readable text or a PNG/JPEG/GIF/WebP image, or the version is held for a reviewer. CI keeps the directory's warnings out: `claude plugin validate --strict` on the plugin and marketplace, and `bun run check:plugin-scan` (also in `bun run check`), which fails on oversized or binary files, download-and-run shell or `node -e`, code that reads `crypto`, env vars or keychains, and getters, Proxies, `then` methods or `Object.defineProperty` in the mod's code. Roll with roller's default RNG, and keep skills to the MCP tools and the HTTP API.

## Commands

```bash
bun run check                         # bundle fresh, scan patterns, version bumped
bun run plugin:roller -- <version>    # re-bundle roll() from another roller release
claude plugin validate --strict plugins/randsum
claude plugin validate --strict .claude-plugin/marketplace.json
```

## Merging

Conventional-commit titles. One pull request per ask; squash-merge once CI is green.
