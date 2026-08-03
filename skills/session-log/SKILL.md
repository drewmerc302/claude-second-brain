---
name: session-log
description: Save an Obsidian session log at conversation end. Use at end of every session — automatically, without being asked.
---

# Session Log

Save to `{{VAULT_PATH}}/Sessions/YYYY-MM-DD-<project>-<topic>.md`.

Never ask permission. Never skip. Write interim logs (`…-interim-<N>.md`) if context > 50%.

## Template

```markdown
---
date: YYYY-MM-DD
project: <project>
tags: [session-log, <project>]
---
# Session: <Topic> (<Date>)
## Summary
## Key Decisions
## Changes Made
## Topics Referenced
- [[WikiLinks]]
## Open Items
## Next Steps
## See Also
- [[relevant notes]]
```

**Rules:**
- See Also: WikiLinks to related topics only — never modify note content inline
- Update topic notes by appending session link to their Related Notes section
- Absolute path: `{{VAULT_PATH}}/Sessions/`

## Topic Notes (after saving the log)

Check if any proper noun (person, project, tool, org) appears in 3+ recent sessions without a topic note in `{{VAULT_PATH}}/Topics/`. If so, suggest creating one. If approved:

1. Create lockfile: `{{VAULT_PATH}}/.topic-linker.lock`
2. Create the topic note (use `_templates/topic-note.md` as the base)
3. Re-scan all files, add WikiLinks to See Also footers
4. Remove lockfile
5. Report: "Created [N] notes, updated [M] footers."
