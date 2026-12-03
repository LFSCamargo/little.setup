#!/usr/bin/env bash
set -euo pipefail

repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../../.." && pwd)
fixture=$(mktemp -d)
trap 'rm -rf -- "$fixture"' EXIT
export HOME="$fixture/home with spaces" XDG_DATA_HOME="$fixture/data with spaces"
export RELEASE_FIXTURES="$fixture/downloads"
unset LITTLE_ENGINE_BIN LITTLE_SETUP_ASSETS
mkdir -p "$HOME" "$XDG_DATA_HOME" "$RELEASE_FIXTURES" "$fixture/bin"
cp "$repo"/artifacts/release/*.tar.gz* "$RELEASE_FIXTURES/"

cat > "$fixture/bin/curl" <<'SH'
#!/usr/bin/env bash
set -euo pipefail
prefix=https://github.com/LFSCamargo/little.setup/releases/latest/download/
while (( $# > 0 )); do
  case "$1" in
    "$prefix"*) name=${1#"$prefix"} ;;
    -o) destination=$2; shift ;;
  esac
  shift
done
cp "$RELEASE_FIXTURES/$name" "$destination"
SH
chmod +x "$fixture/bin/curl"
export PATH="$fixture/bin:/usr/bin:/bin"

bash "$repo/scripts/install.sh"
little="$HOME/.local/bin/little"
[[ $("$little" --help) == *'interactive UI'* ]]
"$little" install zshrc >/dev/null
expected="$XDG_DATA_HOME/little.setup/current/assets/terminal/zshrc"
[[ $(readlink "$HOME/.zshrc") == "$expected" && -s $HOME/.zshrc ]]

bash "$repo/scripts/install.sh"
[[ $(readlink "$HOME/.zshrc") == "$expected" && -s $HOME/.zshrc ]]
current=$(readlink "$XDG_DATA_HOME/little.setup/current")
for checksum in "$RELEASE_FIXTURES"/*.sha256; do
  printf '%064d\n' 0 > "$checksum"
done
if bash "$repo/scripts/install.sh" > "$fixture/failure" 2>&1; then
  echo 'Installer accepted an invalid checksum' >&2
  exit 1
fi
grep -q 'Release checksum does not match' "$fixture/failure"
[[ $(readlink "$XDG_DATA_HOME/little.setup/current") == "$current" ]]
[[ $("$little" --help) == *'interactive UI'* ]]
echo 'Compiled installer tests passed'
