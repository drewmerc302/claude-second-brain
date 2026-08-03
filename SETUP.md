# SETUP — Instructions for Claude Code

You (Claude Code) are the installer. The user has cloned this repo and asked you to
install their second brain. Follow this file top to bottom. Talk the user through
every step in plain language — assume they have never configured Claude Code hooks
or MCP servers before.

**Prime directives:**

1. **MERGE, never overwrite.** `~/.claude/settings.json`, `~/.claude/CLAUDE.md`, and
   any existing skills/hooks must be read before writing. Append and merge only.
   If a file or hook with the same name already exists, stop and ask the user.
2. **Forward slashes everywhere.** Store every path you write into config files with
   forward slashes, even on Windows (`C:/Users/name/ClaudeBrain`). Node and Claude
   Code accept them on all platforms; backslashes cause JSON-escaping bugs.
3. **Quote every path** in shell commands — user directories contain spaces.
4. **Verify each phase before moving on.** The checklist in Phase 9 is mandatory.

Throughout this file, `<home>` means the user's home directory (`~` on macOS/Linux,
`C:/Users/<name>` on Windows) and `<vault>` means the vault path chosen in Phase 2.

---

## Phase 0 — Platform detection

Detect the OS. On Linux, also check for WSL (`grep -i microsoft /proc/version`).

**If WSL:** stop and warn. Obsidian would run on Windows while hooks and the vault
live in Linux — cross-filesystem access via `/mnt/c` is slow and file-watching is
unreliable. Strongly recommend the user instead install Claude Code natively on
Windows and run this setup there. Only proceed in WSL if the user explicitly
accepts the tradeoff after this warning.

---

## Phase 1 — Prerequisites

Check and install as needed. Show the user each command before running it.

**Node.js (≥ 18)** — required for the hooks and the Obsidian MCP server:

- Check: `node --version`
- Install — Windows: `winget install OpenJS.NodeJS.LTS` · macOS: `brew install node`
  · Linux: distro package manager (`apt install nodejs npm`, `dnf install nodejs`, …)
- On Windows, after installing, the user must open a **new** terminal for `node`
  to be on PATH. Re-check before continuing.

**Obsidian:**

- Check — Windows: `winget list --id Obsidian.Obsidian` · macOS: test for
  `/Applications/Obsidian.app` · Linux: `flatpak list | grep -i obsidian` or `which obsidian`
- Install — Windows: `winget install Obsidian.Obsidian` · macOS:
  `brew install --cask obsidian` · Linux: `flatpak install flathub md.obsidian.Obsidian`

**Claude Code** is obviously present (you are running in it).

---

## Phase 2 — Choose the vault location

Ask the user where the vault should live. Default suggestion: `<home>/ClaudeBrain`.

**Windows OneDrive check:** if the user suggests a folder under `Documents` or
`Desktop`, check whether it is OneDrive-redirected (path contains `OneDrive`, or
`echo $env:OneDrive` is set and Documents resolves under it). A cloud-synced vault
causes sync churn and file-lock conflicts — steer them to `<home>/ClaudeBrain`
instead. Same logic applies to iCloud-synced folders on macOS.

Record the chosen path **with forward slashes**. It is used in every later phase.

---

## Phase 3 — Create the vault

Copy the contents of this repo's `vault-scaffold/` directory into `<vault>`
(the `CLAUDE.md`, `_templates/`, and all the empty folders — `.gitkeep` files can
be skipped or copied, they're harmless).

**If the target is an existing vault: NEVER overwrite a file that already exists.**
Create missing folders, copy only files that are absent (an existing vault
`CLAUDE.md` in particular must be left untouched — tell the user it was skipped
and point them at the scaffold copy in this repo if they want to merge by hand).
Result:

```
<vault>/
├── CLAUDE.md
├── Sessions/  Topics/  Conversations/  Resources/  Archive/
├── _templates/   (session-log.md, topic-note.md)
└── _attachments/
```

---

## Phase 4 — Install the session-log skill

1. Check `<home>/.claude/skills/session-log/` does not already exist. If it does, stop and ask.
2. Copy this repo's `skills/session-log/` to `<home>/.claude/skills/session-log/`.
3. In the copied `SKILL.md`, replace every `{{VAULT_PATH}}` with `<vault>`
   (forward slashes).

---

## Phase 5 — Install the hooks

1. Copy `hooks/vault-context-loader.js` and `hooks/stop-session-log-guard.js` to
   `<home>/.claude/hooks/` (create the directory if needed).
2. Write the config file the hooks read, `<home>/.claude/second-brain.json`:

```json
{ "vaultPath": "<vault>" }
```

---

## Phase 6 — Register the hooks in settings.json

Edit `<home>/.claude/settings.json` (create with `{}` if absent). **Read it first;
merge into existing structure — if `hooks`, `SessionStart`, or `Stop` keys already
exist, append to their arrays, never replace them.**

Add these two entries (substitute the real home path, forward slashes):

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          { "type": "command", "command": "node \"<home>/.claude/hooks/vault-context-loader.js\"" }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "node \"<home>/.claude/hooks/stop-session-log-guard.js\"" }
        ]
      }
    ]
  }
}
```

Validate the result is parseable JSON before saving (`node -e "JSON.parse(require('fs').readFileSync('<path>','utf8'))"`).

---

## Phase 7 — Register the Obsidian MCP server

macOS / Linux:

```
claude mcp add obsidian --scope user -- npx -y @mauricio.wolff/mcp-obsidian "<vault>"
```

**Windows (native):** MCP stdio servers cannot spawn `npx` directly (it's a `.cmd`
shim), so wrap it:

```
claude mcp add obsidian --scope user -- cmd /c npx -y @mauricio.wolff/mcp-obsidian "<vault>"
```

`--scope user` makes the vault reachable from every project, not just this repo.

---

## Phase 8 — Global CLAUDE.md rules

Append the contents of this repo's `claude-md/snippets.md` to
`<home>/.claude/CLAUDE.md` (create the file if absent). If the marker line
`claude-second-brain` already appears in the file, skip — already installed.

---

## Phase 9 — Obsidian first run (user does the clicking, you narrate)

Tell the user, step by step, waiting for confirmation between steps:

1. Launch Obsidian.
2. If this is a fresh install, a welcome screen appears — choose **"Open folder as
   vault"** (on the welcome screen, or via the vault-switcher icon bottom-left).
3. Navigate to `<vault>` and select it.
4. Obsidian may ask about trusting the vault / restricted mode — accepting the
   defaults is fine; no community plugins are required for this setup.
5. They should see the folder structure (Sessions, Topics, …) in the left sidebar.
   Suggest opening `CLAUDE.md` to see the vault's own documentation.

---

## Phase 10 — Verify (mandatory)

Run through all of these; report each result to the user:

1. **MCP connects:** `claude mcp list` → `obsidian … ✔ Connected`.
   If it fails on Windows, confirm the `cmd /c` wrapper from Phase 7 was used.
2. **SessionStart hook fires:** pipe a fake event through it directly:
   `echo {"cwd":"<vault>"} | node "<home>/.claude/hooks/vault-context-loader.js"`
   (adjust quoting per shell) → should print a `VAULT CONTEXT` block.
3. **Stop hook parses:** `echo {} | node "<home>/.claude/hooks/stop-session-log-guard.js"`
   → should print nothing and exit 0.
4. **settings.json still valid:** re-run the JSON.parse check from Phase 6.
5. **End-to-end:** write a test note to `<vault>/Sessions/` (use the template),
   have the user confirm it appears in Obsidian, then delete it.
6. Tell the user to **restart Claude Code** (new session) — the first real session
   should begin with a `VAULT CONTEXT (auto-loaded):` block.

---

## Troubleshooting

- **`obsidian` MCP shows "Failed to connect" on Windows** → re-add with the
  `cmd /c npx` wrapper (Phase 7). This is the #1 Windows failure.
- **Hooks never fire / `node` not found** → `node` isn't on the PATH Claude Code
  uses. Replace `node` in settings.json with the absolute path to the node binary
  (`where node` / `which node`).
- **`VAULT CONTEXT` block is empty-ish on first sessions** → expected. It fills as
  session logs accumulate. Topic suggestions also need history: a topic is only
  proposed after a name recurs across 3+ session logs, so the first ones typically
  appear after a week or two of regular use.
- **Session-log nudge fires too often / never** → tune `PROMPT_THRESHOLD` /
  `TOOLUSE_THRESHOLD` at the top of `stop-session-log-guard.js`.
- **Vault inside OneDrive/iCloud misbehaving** → move it to a non-synced folder,
  update `second-brain.json`, re-run Phase 7 with the new path.

---

## Optional next step (not part of this install)

**Semantic search:** the [Smart Connections](https://obsidian.md/plugins?id=smart-connections)
Obsidian community plugin + the `@yejianye/smart-connections-mcp` MCP server add
embedding-based "find related notes" on top of keyword search. Worth adding once
the vault has real content — pointless on day one. Requires enabling community
plugins in Obsidian and letting the plugin build embeddings.
