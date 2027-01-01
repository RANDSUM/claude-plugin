---
description: Roll dice with RANDSUM, e.g. /roll 4d6L or /roll 1d20+5
argument-hint: '[notation]'
---

The user ran `/roll` to roll dice themselves. The notation they typed follows as the command's arguments.

Roll it with the RANDSUM MCP server's `roll` tool (`mcp__plugin_randsum_randsum__roll` in Claude Code), passing the notation exactly as typed. If nothing was typed, roll `1d20`. If the user wrote several rolls separated by commas, roll each one.

Reply in one or two short lines: the notation, the dice, and the total as `= 14`. Dice with words on their faces have no total: say what they show instead. If the roll was rejected, say why in one line and suggest the corrected notation; the `validate` tool can explain it.

Never invent a result. If the tool is not available or fails, say that the roll could not be made, and roll nothing yourself.

This is the user's own roll: use the result as rolled and do not reroll it.
