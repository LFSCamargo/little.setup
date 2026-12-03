#!/bin/zsh -f

set -e
command -v eza >/dev/null || { print -ru2 -- 'eza is required for this test'; exit 1; }
source "${0:A:h:h}/assets/terminal/aliases.zsh"

fixture=$(mktemp -d)
trap 'rm -r -- "$fixture"' EXIT
mkdir -p "$fixture/apps/cli"
touch "$fixture/apps/cli/package.json"

[[ $(ls "$fixture") == *apps* ]]
[[ $(lt "$fixture/apps") == *package.json* ]]
print 'eza aliases accept directory arguments'
