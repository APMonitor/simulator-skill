#!/usr/bin/env bash
# build.sh: generate the per-platform copies of the skill from source/.
#
#   skill/claude/plant-simulator-builder        Claude (Claude Code, Claude apps, API)
#   skill/codex/plant-simulator-builder         OpenAI Codex
#   skill/antigravity/plant-simulator-builder   Google Antigravity
#   skill/dist/*.zip                            one archive per platform
#
# Each copy is self-contained. The three differ only in the platform notes
# appended to SKILL.md and in the small extra files each platform uses.
# Edit source/ only, then run this script. Never edit the generated copies.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
name=plant-simulator-builder
src="$here/source/$name"

for platform in claude codex antigravity; do
  out="$here/$platform"
  rm -rf "$out"
  mkdir -p "$out/$name"
  # copy the skill, leaving out build litter
  (cd "$src" && tar --exclude='node_modules' --exclude='__pycache__' --exclude='*.pyc' \
      --exclude='*.aux' --exclude='*.log' --exclude='*.bbl' --exclude='*.blg' --exclude='*.out' \
      --exclude='*.fls' --exclude='*.fdb_latexmk' --exclude='main.pdf' -cf - .) | (cd "$out/$name" && tar -xf -)
  cat "$here/source/platform/$platform.md" >> "$out/$name/SKILL.md"
  case "$platform" in
    codex)
      mkdir -p "$out/$name/agents"
      cp "$here/source/extras/codex/agents/openai.yaml" "$out/$name/agents/openai.yaml"
      cp "$here/source/extras/codex/AGENTS-snippet.md" "$out/AGENTS-snippet.md"
      ;;
    antigravity)
      cp -r "$here/source/extras/antigravity/workflows" "$out/workflows"
      cp -r "$here/source/extras/antigravity/rules" "$out/rules"
      ;;
  esac
  chmod +x "$out/$name"/scripts/*.py
done

if command -v zip >/dev/null 2>&1; then
  rm -rf "$here/dist"; mkdir -p "$here/dist"
  for platform in claude codex antigravity; do
    (cd "$here/$platform" && zip -qr "$here/dist/$name-$platform.zip" .)
  done
  echo "archives: $(ls "$here/dist" | tr '\n' ' ')"
fi
echo "built: claude/ codex/ antigravity/  ($(find "$src" -type f | wc -l) source files each)"
