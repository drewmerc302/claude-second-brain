# claude-second-brain

A self-installing "second brain" for Claude Code users: an Obsidian vault that
Claude reads at the start of every session and writes to at the end of every
session. Over time it compounds — Claude remembers what you worked on, decisions
you made, and the people/projects/tools that keep coming up.

**What you get after install:**

- **Session logs** — every substantive Claude Code session ends with a structured
  log (summary, decisions, changes, open items) written to your vault.
- **Session-start context** — every new session opens with your recent sessions
  and known topics already in Claude's context. "Continue where we left off" works.
- **Topic notes** — when a person, project, or tool recurs across sessions, Claude
  proposes a hub note for it and cross-links everything.
- **Vault-first research** — Claude searches your vault before reaching for the
  web or re-exploring a codebase.
- **A plain Obsidian vault** — everything is markdown with wikilinks. Browse it,
  edit it, graph-view it; no lock-in.

Works on **Windows, macOS, and Linux**. The installer is Claude Code itself — it
detects your platform and does the right thing.

## Requirements

- [Claude Code](https://claude.ai/code) (any paid Claude plan)
- Node.js ≥ 18 and [Obsidian](https://obsidian.md) — the installer offers to
  install both if missing

## Install

```
git clone https://github.com/drewmerc302/claude-second-brain
cd claude-second-brain
claude "Read SETUP.md and follow it to install my second brain."
```

(No git? GitHub → **Code → Download ZIP**, extract, open a terminal in the folder,
run the `claude` command.)

Claude walks you through everything, including the two minutes of clicking needed
in Obsidian itself. Total time: about five minutes.

## What the installer touches

| Location | What |
|---|---|
| `<your chosen vault path>` | New Obsidian vault (folders + templates, no content) |
| `~/.claude/skills/session-log/` | The session-log skill |
| `~/.claude/hooks/` | Two Node hook scripts (session-start context, end-of-session nudge) |
| `~/.claude/second-brain.json` | One-line config: where your vault is |
| `~/.claude/settings.json` | Two hook registrations (**merged**, never overwritten) |
| `~/.claude/CLAUDE.md` | Two appended rules (session logging, vault-first search) |
| Claude Code MCP config | `obsidian` MCP server pointed at your vault |

Nothing else. No telemetry, no accounts, no cloud services — the vault is local
files on your machine.

## Uninstall

1. Remove the two hook entries from `~/.claude/settings.json`
2. Delete `~/.claude/hooks/vault-context-loader.js`, `~/.claude/hooks/stop-session-log-guard.js`, `~/.claude/second-brain.json`, and `~/.claude/skills/session-log/`
3. `claude mcp remove obsidian`
4. Remove the `claude-second-brain` block from `~/.claude/CLAUDE.md`
5. Your vault is yours — keep it, it's just markdown

Or ask Claude: *"Uninstall my second brain per the README's uninstall section."*

## Day one vs. day thirty

Expect the first sessions to feel empty — the context block has nothing to show
yet, and topic suggestions only start once a name has recurred across 3+ session
logs. That's by design. The system pays off on a timescale of weeks: by then,
starting Claude in a project you touched a month ago instantly surfaces what you
did and why.

## FAQ

**Does this send my notes anywhere?** The vault is read by Claude Code the same
way any file you open with it is — within your existing Claude subscription.
Nothing extra leaves your machine.

**Token cost?** The session-start context block is roughly 500–1000 tokens per
session. Negligible on any plan.

**Can I use an existing vault?** Yes — point the installer at it. Missing
scaffold folders are created alongside your notes; any file that already exists
(including your vault's `CLAUDE.md`) is skipped, never overwritten.

**Semantic search?** Optional follow-up once your vault has content — see the
last section of `SETUP.md`.
