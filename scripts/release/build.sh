#!/usr/bin/env bash
set -euo pipefail

repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
cd "$repo"
output=$repo/artifacts/release

case "$(uname -s)" in
  Darwin) os=macos ;;
  Linux) os=linux ;;
  *) echo 'Unsupported operating system' >&2; exit 1 ;;
esac
case "$(uname -m)" in
  arm64|aarch64) arch=arm64 ;;
  x86_64) arch=x86_64 ;;
  *) echo 'Unsupported CPU architecture' >&2; exit 1 ;;
esac

package=$(mktemp -d)
trap 'rm -rf -- "$package"' EXIT
mkdir -p "$output"
cargo build --locked --release -p little-engine
(cd "$package" && bun "$repo/scripts/release/compile-cli.mjs" "$package/little-cli")
install -m 755 "${CARGO_TARGET_DIR:-target}/release/little-engine" "$package/little-engine"
install -m 755 scripts/release/launcher.sh "$package/little"
cp -R packages/dotfiles/assets "$package/assets"

"$package/little" --help
"$package/little" list dotfiles

archive=little-setup-$os-$arch.tar.gz
COPYFILE_DISABLE=1 tar -czf "$output/$archive" -C "$package" little little-cli little-engine assets
(cd "$output" && shasum -a 256 "$archive" > "$archive.sha256")
