Canonical cross-tool agent configuration lives here.

Layout:

```text
.agents/
├── README.md
└── skills/
    ├── api-module-writer/
    │   └── SKILL.md
    ├── api-test-writer/
    │   └── SKILL.md
    ├── api-integration/
    │   └── SKILL.md
    ├── frontend-component-writer/
    │   └── SKILL.md
    ├── frontend-design/
    │   └── SKILL.md
    ├── market-aware-prisma-change/
    │   └── SKILL.md
    ├── prisma-cli/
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

Doc alignment:

- `docs/README.md` is the doc index
- `docs/frontend.md` is the frontend invariant doc used by web-focused skills
- `docs/backend.md` is the backend invariant doc used by API and integration skills

Current skill map:

- `api-module-writer` - normal `apps/api` route/controller/service/schema work
- `api-test-writer` - Vitest and Supertest coverage for `apps/api`
- `frontend-component-writer` - standard UI implementation in `apps/web`
- `frontend-design` - distinctive or design-sensitive UI work
- `shadcn` - primitives and `components/ui` work
- `api-integration` - wiring `apps/web` to `apps/api` and shared contracts
- `market-aware-prisma-change` - dual-market Prisma schema and migration workflow
- `prisma-cli` - repo-local Prisma CLI reference based on Prisma's official skill
