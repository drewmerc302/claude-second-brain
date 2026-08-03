# Second Brain Vault

Purpose: Compounding personal knowledge base — session logs, topic notes, and reference material that Claude Code reads and writes across every project.

## Structure

```
vault/
├── Sessions/          # Claude Code session logs (one per work session)
├── Topics/            # topic hub notes (people, projects, tools, orgs)
├── Conversations/     # raw conversation exports
├── Resources/         # reference material
├── Archive/           # historical docs
├── _templates/        # note templates
└── _attachments/      # images and PDFs
```

## Conventions

- All notes use YAML frontmatter: `date`, `tags` minimum
- Wikilinks use `[[Note Name]]` format — filenames are unique, no paths needed
- Session logs: `Sessions/YYYY-MM-DD-<project>-<topic>.md`
- Topic notes are hubs: they link to sessions, sessions link back via See Also
- Never modify past session logs — append-only history

## How Claude uses this vault

- **Session start:** a hook injects recent sessions + known topics into context
- **During work:** search here before external research (`mcp__obsidian__search_notes`)
- **Session end:** the session-log skill writes a log to `Sessions/`
- **Topic creation:** when a proper noun shows up in 3+ session logs without a
  topic note, Claude proposes creating one in `Topics/`
