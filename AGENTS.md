# AGENTS.md

The RANDSUM plugin for Claude Code, moved here from RANDSUM/randsum with its history. The root `.claude-plugin/marketplace.json` lists it; the plugin itself is [`plugins/randsum/`](./plugins/randsum). RANDSUM/randsum keeps a marketplace entry that points here, so people who added that marketplace keep getting updates.

`plugins/randsum/README.md` is user-facing: Anthropic's plugin directory shows it as the listing description, and the directory's security scan reads it as the plugin's disclosure of what it runs and connects to. Keep it to what a user gets, how to install it, what leaves their machine, privacy and support. Maintainer notes live here, outside the plugin folder, because people who install the plugin get only `plugins/randsum/`, and `claude plugin validate` warns on a `CLAUDE.md` inside it.

## The randsum plugin

- Four skills in `plugins/randsum/skills/`, each `<name>/SKILL.md` with YAML front matter (`name`, `description`) plus optional `references/` that Claude loads on demand.
- `plugins/randsum/.mcp.json` connects only the hosted MCP server at `https://api.randsum.dev/mcp` (RANDSUM/randsum's `apps/api`).
- `plugins/randsum/.claude-plugin/plugin.json` sets `version`, and Claude Code keeps installed users on it until it changes, so every change under `plugins/randsum/` bumps it (patch for fixes and wording, minor for new skills or commands). `bun run check:plugin-version` fails a PR that changes the plugin without a bump. Of the directory listing fields it carries only `privacyPolicyUrl` (https://randsum.dev/privacy/), which Jrvs chose to set on Dec 26 2026 although the portal shows a "no action needed" warning for it; without it the portal notes that it took the URL from the README. It carries no `icon`, `documentationUrl` or `supportUrl`: the directory takes the docs and support links from the README instead, and finds `plugins/randsum/.claude-plugin/icon.png` (the RANDSUM pip-R logo at 1024 px, rendered from RANDSUM/randsum's `apps/site/public/brand/randsum-mark-knockout.svg`; the directory wants 512 to 2048 px) without an `icon` field. It reads that icon only on the first save or submission. The privacy policy is RANDSUM/randsum's `apps/site/src/content/docs/privacy.mdx`; when the plugin starts sending anything new, update both it and the README's disclosure.
- The marketplace entry carries a `relevance` block, so Claude Code can suggest the plugin when a session reads a `*.randsum.json` spec or a `package.json` that depends on `@randsum/roller`, `@randsum/games` or `@randsum/mcp`.
- The site lists every agent channel on randsum.dev/tools/agents, from RANDSUM/randsum's `apps/site/src/utils/agents.ts`. A new channel is one entry there plus its own doc page.

## The `/roll` command

`plugins/randsum/commands/roll.md` is a plain Markdown command: Claude rolls the typed notation with the hosted MCP server's `roll` tool. The plugin used to ship `/roll` as a mod (a hooks module with a bundled roller that rolled with no model turn). Anthropic's directory accepts mods, scripts and any file but Markdown, text, JSON, YAML and images only from Verified organizations, and refuses a mod that answers a hook instead of passing it on, so Jrvs dropped the mod on Dec 26 2026 for the official path: skills, commands, the MCP server, Markdown and JSON only. `bun run check:plugin-scan` holds the plugin folder to that list.

## Local work

Skills do not load just because you are working inside this repo. Load the working tree with `claude --plugin-dir plugins/randsum`.

## Evals

`bun run eval:plugin` checks that Claude uses the plugin as promised: it rolls a casual request with the tool, answers an odds question without rolling, and never makes up a number when the tool fails. The cases are in `evals/randsum-plugin/`, outside the plugin so that nobody installs them, and the dice tools are mocked. Run it by hand before you change a skill's wording. It spends your own Claude allowance, up to a fixed ceiling, so CI does not run it.

## Anthropic's directory

The plugin and the hosted MCP server are submitted separately at claude.ai/directory/manage: the plugin as a **Plugin bundle** with plugin path `plugins/randsum`, the server as an **MCP connector**. After the first listing, merges to `main` reach the directory automatically through its tracked-branch scan. RANDSUM is not a Verified organization, so `plugins/randsum/` holds only Markdown, JSON and PNG/JPEG/GIF/WebP images: no scripts, hooks or mods, no file starting with `#!`, no `CLAUDE.md` or `AGENTS.md`, each file under 256 KiB and the non-image files under 500 KiB together. CI keeps the directory's blocks and warnings out: `claude plugin validate --strict` on the plugin and marketplace, and `bun run check:plugin-scan` (also in `bun run check`), which fails on any file outside that list and on download-and-run shell wording (`curl` beside "shell", `node -e`, `npx`). Skills and commands roll only through the MCP tools, run no package installs, and name the HTTP API only as code for the user's own project: on Dec 28 2026 the directory's policy check held the plugin for a person's approval while skills told Claude to `npm install` a package to simulate and to call the HTTP API as a fallback. `check:plugin-scan` fails on an install command (`npm install`, `bun add`, `pip install` and the like). On Jan 1 2027 the policy check also flagged plain words in the plugin's text: package manager names, "install", settings, credentials, hooks, `.mcp.json`, shell-style variables (`$ARGUMENTS`) and character codes (backslash escapes). It matches words, so even a disclosure such as "no hooks" trips it; `check:plugin-scan` fails on them too. This file and the repo's top-level README are outside the plugin folder and are not checked.

## Commands

```bash
bun run check                         # scan patterns, version bumped
claude plugin validate --strict plugins/randsum
claude plugin validate --strict .claude-plugin/marketplace.json
```

## Merging

Conventional-commit titles. One pull request per ask; squash-merge once CI is green.
