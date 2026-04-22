#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(git rev-parse --show-toplevel)"
SOURCE_DIR="$ROOT_DIR/.agents/skills"
CLAUDE_DIR="$ROOT_DIR/.claude/skills"

if [ ! -d "$SOURCE_DIR" ]; then
  printf 'Missing source skills directory: %s\n' "$SOURCE_DIR" >&2
  exit 1
fi

mkdir -p "$CLAUDE_DIR"

# Rebuild Claude skill mirrors from the canonical .agents source.
find "$CLAUDE_DIR" -mindepth 1 -maxdepth 1 -type d -exec rm -rf {} +

for skill_dir in "$SOURCE_DIR"/*; do
  [ -d "$skill_dir" ] || continue

  skill_name="$(basename "$skill_dir")"
  mkdir -p "$CLAUDE_DIR/$skill_name"
  cp "$skill_dir/SKILL.md" "$CLAUDE_DIR/$skill_name/SKILL.md"
done

cat > "$CLAUDE_DIR/README.md" <<'EOF'
Claude Code skill mirrors live here.

Generated from `.agents/skills/` by `pnpm skills:sync`.
Do not edit these copies by hand; update the canonical files instead.
EOF

printf 'Synced skills from %s to %s\n' "$SOURCE_DIR" "$CLAUDE_DIR"
