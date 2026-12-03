#!/usr/bin/env bash
set -euo pipefail

# External Bootstrap & Delivery Pipeline for little.setup
# Runs cleanly outside the CLI: install -> format -> lint -> typecheck -> build -> test -> validate

MODE="${1:---all}"
PM="bun"
RUN="bun"

log() {
  printf "\n[pipeline] %s\n" "$1"
}

run_install() {
  log "1/6 Installing workspace dependencies with ${PM}..."
  ${PM} install
}

run_checks() {
  log "2/6 Checking root formatting (Prettier)..."
  ${RUN} format:check
  log "3/6 Running root-only linter (oxlint)..."
  ${RUN} lint
  log "3a/6 Checking for unused files, exports and dependencies (knip)..."
  ${RUN} knip
  log "3b/6 Checking agent skill mirrors (.ai/skills is the source of truth)..."
  node scripts/sync-skills.mjs --check
  log "4/6 Running workspace typecheck..."
  ${RUN} typecheck
}

run_build() {
  log "5/6 Building all workspace packages & apps..."
  ${RUN} build
}

run_test() {
  log "6/6 Running test suite & pattern validation gate..."
  ${RUN} test
  node scripts/validate.mjs
}

case "${MODE}" in
  --install) run_install ;;
  --check) run_checks ;;
  --build) run_build ;;
  --test) run_test ;;
  --all)
    run_install
    run_checks
    run_build
    run_test
    log "All pipeline stages succeeded!"
    ;;
  *)
    echo "Usage: ./scripts/pipeline.sh [--all|--install|--check|--build|--test]"
    exit 1
    ;;
esac
