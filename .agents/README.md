Canonical cross-tool agent configuration lives here.

Layout:

```text
.agents/
├── README.md
└── skills/
    ├── api-integration/
    │   └── SKILL.md
    ├── frontend-component-writer/
    │   └── SKILL.md
    ├── frontend-design/
    │   └── SKILL.md
    └── shadcn/
        └── SKILL.md
```

Why this exists:

- Codex officially supports repo-local skills in `.agents/skills/`.
- OpenCode also discovers repo-local skills in `.agents/skills/`.
- Claude Code can use mirrored copies in `.claude/skills/`.
- Cursor does not use the same native skill format, so it gets `.cursor/rules/` adapters that point back to these canonical skills.

Team workflow:

1. Edit the canonical skill in `.agents/skills/<name>/SKILL.md`.
2. Run `pnpm skills:sync` to refresh the Claude Code mirrors in `.claude/skills/`.
3. If the skill needs Cursor discoverability, update the corresponding `.cursor/rules/*.mdc` adapter.

The root `AGENTS.md` remains the always-on repo guidance. Skills here are for task-specific workflows.
