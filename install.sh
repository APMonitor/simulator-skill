#!/usr/bin/env bash
# install.sh: copy the skill to where an agent looks for it.
#
#   ./install.sh claude      --project <repo>     ->  <repo>/.claude/skills/plant-simulator-builder
#   ./install.sh claude      --user               ->  ~/.claude/skills/plant-simulator-builder
#   ./install.sh codex       --project <repo>     ->  <repo>/.agents/skills/plant-simulator-builder
#   ./install.sh codex       --user               ->  ~/.codex/skills/plant-simulator-builder
#   ./install.sh antigravity --project <repo>     ->  <repo>/.agents/skills/plant-simulator-builder
#                                                     plus <repo>/.agent/workflows and <repo>/.agent/rules
#   ./install.sh antigravity --user               ->  ~/.gemini/antigravity/skills/plant-simulator-builder
#
#   --dest <dir>   install the skill folder into <dir> instead (overrides the defaults above)
#   --force        replace an existing copy
#   --dry-run      print what would be done
#
# Skill locations have changed between product versions. If the agent does not
# list the skill after installing, check the product's current documentation
# and use --dest. See README.md.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
name=plant-simulator-builder
usage() { sed -n '2,19p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 2; }

platform="${1:-}"; shift || true
case "$platform" in claude|codex|antigravity) ;; *) usage ;; esac
scope=""; project=""; dest=""; force=0; dry=0
while [ $# -gt 0 ]; do
  case "$1" in
    --project) scope=project; project="${2:-}"; shift 2 || usage ;;
    --user) scope=user; shift ;;
    --dest) dest="${2:-}"; shift 2 || usage ;;
    --force) force=1; shift ;;
    --dry-run) dry=1; shift ;;
    *) usage ;;
  esac
done
[ -d "$here/$platform/$name" ] || { echo "run ./build.sh first: $here/$platform/$name is missing" >&2; exit 1; }

extras=""
if [ -z "$dest" ]; then
  case "$platform:$scope" in
    claude:project)      dest="$project/.claude/skills" ;;
    claude:user)         dest="$HOME/.claude/skills" ;;
    codex:project)       dest="$project/.agents/skills" ;;
    codex:user)          dest="$HOME/.codex/skills" ;;
    antigravity:project) dest="$project/.agents/skills"; extras="$project/.agent" ;;
    antigravity:user)    dest="$HOME/.gemini/antigravity/skills" ;;
    *) usage ;;
  esac
fi
if [ "$scope" = project ] && [ ! -d "$project" ]; then echo "no such project folder: $project" >&2; exit 1; fi

run() { if [ "$dry" = 1 ]; then echo "would: $*"; else "$@"; fi; }
target="$dest/$name"
if [ -e "$target" ]; then
  if [ "$force" = 1 ]; then run rm -rf "$target"; else echo "already installed: $target (use --force to replace)" >&2; exit 1; fi
fi
run mkdir -p "$dest"
run cp -r "$here/$platform/$name" "$target"
echo "skill: $target"

if [ -n "$extras" ]; then
  for kind in workflows rules; do
    run mkdir -p "$extras/$kind"
    for f in "$here/antigravity/$kind"/*.md; do
      if [ -e "$extras/$kind/$(basename "$f")" ] && [ "$force" != 1 ]; then echo "kept existing $extras/$kind/$(basename "$f")"; continue; fi
      run cp "$f" "$extras/$kind/"
      echo "$kind: $extras/$kind/$(basename "$f")"
    done
  done
fi
if [ "$platform" = codex ]; then
  echo "next: paste $here/codex/AGENTS-snippet.md into the project's AGENTS.md and fill the placeholders"
fi
