#!/usr/bin/env bash
set -euo pipefail

fail() { printf '%s\n' "$*" >&2; exit 1; }

replace_link() {
  case "$os" in
    macos) mv -fh -- "$1" "$2" ;;
    linux) mv -fT -- "$1" "$2" ;;
  esac
}

main() {
  local os arch base asset expected actual release_dir
  case "$(uname -s)" in
    Darwin) os=macos ;;
    Linux) os=linux ;;
    *) fail 'little.setup supports macOS and Linux' ;;
  esac
  case "$(uname -m)" in
    arm64|aarch64) arch=arm64 ;;
    x86_64) arch=x86_64 ;;
    *) fail 'little.setup supports ARM64 and x86-64' ;;
  esac

  local data_dir="${XDG_DATA_HOME:-$HOME/.local/share}/little.setup" bin_dir="$HOME/.local/bin"
  base=https://github.com/LFSCamargo/little.setup/releases/latest/download
  asset=little-setup-$os-$arch.tar.gz
  [[ ! -d $data_dir/current || -L $data_dir/current ]] || fail "Expected a symlink at $data_dir/current"
  [[ ! -d $bin_dir/little || -L $bin_dir/little ]] || fail "Expected a file or symlink at $bin_dir/little"
  mkdir -p "$data_dir/releases" "$bin_dir"
  work=$(mktemp -d "$data_dir/.install.XXXXXXXX")
  launcher_stage=$(mktemp -d "$bin_dir/.little.XXXXXXXX")
  trap 'rm -rf -- "$work" "$launcher_stage"' EXIT

  curl --proto '=https' --tlsv1.2 -fsSL "$base/$asset" -o "$work/$asset"
  curl --proto '=https' --tlsv1.2 -fsSL "$base/$asset.sha256" -o "$work/$asset.sha256"
  IFS=' ' read -r expected _ < "$work/$asset.sha256"
  [[ $expected =~ ^[0-9a-f]{64}$ ]] || fail 'Invalid release checksum'
  if command -v sha256sum >/dev/null; then
    actual=$(sha256sum < "$work/$asset")
  else
    actual=$(shasum -a 256 < "$work/$asset")
  fi
  [[ ${actual%% *} == "$expected" ]] || fail 'Release checksum does not match the download'

  mkdir "$work/package"
  tar -xzf "$work/$asset" -C "$work/package"
  [[ -x $work/package/little && -x $work/package/little-cli && -x $work/package/little-engine && -d $work/package/assets ]] || fail 'Incomplete release archive'
  "$work/package/little" --help >/dev/null

  release_dir=$(mktemp -d "$data_dir/releases/$os-$arch.XXXXXXXX")
  mv -- "$work/package" "$release_dir/package"
  ln -s "$release_dir/package" "$work/current"
  ln -s "$data_dir/current/little" "$launcher_stage/little"
  replace_link "$work/current" "$data_dir/current"
  replace_link "$launcher_stage/little" "$bin_dir/little"

  printf 'Installed %s\n' "$bin_dir/little"
  case ":$PATH:" in
    *":$bin_dir:"*) printf 'Run: little\n' ;;
    *) printf 'Run: "%s/little"\nAdd %s to your PATH to run little from anywhere.\n' "$bin_dir" "$bin_dir" ;;
  esac
}

main "$@"
