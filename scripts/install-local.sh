#!/usr/bin/env bash
# Builds the Rust engine + Ink CLI and installs a `little` command in ~/.local/bin.
# Usage: scripts/install-local.sh [--uninstall]
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BIN_DIR="${HOME}/.local/bin"
TARGET="${BIN_DIR}/little"

if [[ "${1:-}" == "--uninstall" ]]; then
  rm -f "${TARGET}"
  echo "Removed ${TARGET}."
  exit 0
fi

echo "Building little-engine (Rust)..."
cargo build --release -p little-engine --manifest-path "${REPO_ROOT}/Cargo.toml"
echo "Building the Ink CLI..."
(cd "${REPO_ROOT}/apps/cli" && "${REPO_ROOT}/node_modules/.bin/tsc" -p tsconfig.json)

mkdir -p "${BIN_DIR}"
cat > "${TARGET}" <<EOF
#!/usr/bin/env bash
set -euo pipefail
export LITTLE_ENGINE_BIN="${REPO_ROOT}/target/release/little-engine"
exec node "${REPO_ROOT}/apps/cli/dist/main.js" "\$@"
EOF
chmod +x "${TARGET}"
echo "Installed ${TARGET}"
case ":${PATH}:" in
  *":${BIN_DIR}:"*) echo "Run: little" ;;
  *) echo "Add to ~/.zshrc: export PATH=\"\$HOME/.local/bin:\$PATH\"" ;;
esac
