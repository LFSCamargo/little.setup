#!/usr/bin/env bash
set -euo pipefail

launcher=$0
if [[ -L $launcher ]]; then
  target=$(readlink "$launcher")
  case "$target" in
    /*) launcher=$target ;;
    *) launcher=$(dirname "$launcher")/$target ;;
  esac
fi
package_dir=$(cd -L -- "$(dirname "$launcher")" && pwd -L)
export LITTLE_ENGINE_BIN="${LITTLE_ENGINE_BIN:-$package_dir/little-engine}"
export LITTLE_SETUP_ASSETS="${LITTLE_SETUP_ASSETS:-$package_dir/assets}"
exec "$package_dir/little-cli" "$@"
