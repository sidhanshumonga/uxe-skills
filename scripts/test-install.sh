#!/usr/bin/env bash
# Requires Claude Code and the skills CLI on PATH. Runs outside the user's profiles.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
export HOME="$scratch" CLAUDE_CONFIG_DIR="$scratch/.claude" XDG_CONFIG_HOME="$scratch/.config"
export CODEX_HOME="$scratch/.codex" DISABLE_TELEMETRY=1 DO_NOT_TRACK=1 SKILLS_NO_TELEMETRY=1
cd "$scratch"
claude plugin marketplace add "$root"
for dir in "$root"/plugins/*; do
  claude plugin install "$(basename "$dir")@uxe-skills"
done
claude plugin list
names=(motion states forms interaction-a11y optimistic microcopy haptics-sound feel-audit)
for agent in codex cursor github-copilot gemini-cli; do
  mkdir "$scratch/$agent"
  cd "$scratch/$agent"
  skills add "$root" --skill "${names[@]}" --agent "$agent" --copy -y
  for name in "${names[@]}"; do
    diff -qr "$root"/plugins/*/skills/"$name" ".agents/skills/$name"
  done
  echo "Verified $agent"
done
