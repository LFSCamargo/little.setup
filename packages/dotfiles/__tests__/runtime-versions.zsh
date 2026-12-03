#!/bin/zsh -f

set -e
zshrc=${0:A:h:h}/assets/terminal/zshrc
fixture=$(mktemp -d)
trap 'rm -r -- "$fixture"' EXIT

export HOME=$fixture ZDOTDIR=$fixture TERM_PROGRAM=WarpTerminal
export BUNVM_DIR=$HOME/.bunvm GVM_ROOT=$HOME/.gvm
mkdir -p "$HOME/.nvm" "$BUNVM_DIR/etc" "$GVM_ROOT/scripts" "$HOME/first/src" "$HOME/second/src" "$HOME/missing"
unset RUSTUP_TOOLCHAIN GOTOOLCHAIN

cat > "$HOME/.nvm/nvm.sh" <<'EOF'
nvm_find_nvmrc() {
  local dir=$PWD
  while [[ $dir != / ]]; do
    if [[ -f $dir/.nvmrc ]]; then
      print -r -- "$dir/.nvmrc"
      return
    fi
    dir=${dir:h}
  done
}
nvm() {
  [[ $1 == use ]] || return 1
  if (( $# == 2 )); then
    node_version=$2
  else
    node_version=$(<"$(nvm_find_nvmrc)")
  fi
}
EOF

cat > "$BUNVM_DIR/bunvm.sh" <<'EOF'
BUNVM_VERSIONS=$BUNVM_DIR/versions
BUNVM_ETC=$BUNVM_DIR/etc
autoload_bunvm() { print -r -- 'unexpected BunVM hook' >> "$HOME/calls"; }
autoload -Uz add-zsh-hook
add-zsh-hook chpwd autoload_bunvm
bunvm() {
  [[ $1 == use && $# == 2 ]] || return 1
  local bin=$BUNVM_VERSIONS/bun-$2/bin
  print -r -- "$2" >> "$HOME/calls"
  [[ -x $bin/bun ]] || return 1
  # BunVM only prepends the bin directory if it is absent from PATH.
  (( ${path[(Ie)$bin]} )) || path=("$bin" $path)
  print -r -- "$2" > "$BUNVM_ETC/current"
}
EOF

cat > "$GVM_ROOT/scripts/gvm" <<'EOF'
gvm() {
  [[ $1 == use && $# == 2 ]] || return 1
  gvm_go_name=$2
}
# The shared hook owns cd after loading GVM.
cd() { return 1; }
EOF
mkdir -p "$GVM_ROOT/environments"
for version in go1.23.12 go1.25.2 go1.27.4; do
  mkdir -p "$GVM_ROOT/gos/$version/bin"
  ln -s /usr/bin/true "$GVM_ROOT/gos/$version/bin/go"
  touch "$GVM_ROOT/environments/$version"
done
mkdir -p "$HOME/.cargo/bin"
cat > "$HOME/.cargo/bin/rustup" <<'EOF'
#!/bin/sh
case "$1 $2" in
  'show active-toolchain') printf '%s\n' "$PWD" >> "$HOME/rustup-calls" ;;
  'run nightly') ;;
  *) exit 1 ;;
esac
EOF
chmod +x "$HOME/.cargo/bin/rustup"

for version in 1.2.3 1.3.4; do
  bin=$BUNVM_DIR/versions/bun-$version/bin
  mkdir -p "$bin"
  printf '#!/bin/sh\nprintf "%%s\\n" %s\n' "$version" > "$bin/bun"
  chmod +x "$bin/bun"
done
print -r -- 22 > "$HOME/first/.nvmrc"
print -r -- 24 > "$HOME/second/.nvmrc"
print -rn -- $' v1.2.3\r\n' > "$HOME/first/.bun-version"
print -r -- 1.3.4 > "$HOME/second/.bun-version"
print -r -- 1.9.9 > "$HOME/missing/.bun-version"
print -r -- go1.23.12 > "$HOME/first/.go-version"
print -r -- go1.27.4 > "$HOME/second/.go-version"
print -r -- go1.27.0 > "$HOME/missing/.go-version"
print -r -- stable > "$HOME/first/rust-toolchain"
printf '[toolchain]\nchannel = "stable"\n' > "$HOME/second/rust-toolchain.toml"
print -r -- original-default > "$BUNVM_DIR/etc/current"

cd "$HOME/first/src"
source "$zshrc"
[[ $node_version == 22 && $(bun --version) == 1.2.3 ]]
[[ $gvm_go_name == go1.23.12 && $GOTOOLCHAIN == local ]]
[[ $(<"$HOME/rustup-calls") == "$HOME/first/src" ]]
cd "$HOME/second/src"
[[ $node_version == 24 && $(bun --version) == 1.3.4 ]]
[[ $gvm_go_name == go1.27.4 ]]
cd "$HOME/first"
[[ $node_version == 22 && $(bun --version) == 1.2.3 ]]
cd src
cd "$HOME/missing"
cd "$HOME"
[[ $(bun --version) == 1.2.3 ]]
[[ $gvm_go_name == go1.23.12 ]]
[[ $(<"$HOME/calls") == $'1.2.3\n1.3.4\n1.2.3\n1.9.9' ]]

runtime-use node 20
runtime-use bun 1.3.4
runtime-use go 1.25.2
runtime-use rust nightly
cd "$HOME/first/src"
[[ $node_version == 20 && $(bun --version) == 1.3.4 ]]
[[ $gvm_go_name == go1.25.2 && $RUSTUP_TOOLCHAIN == nightly ]]
runtime-use node project
runtime-use bun project
runtime-use go project
runtime-use rust project
[[ $node_version == 22 && $(bun --version) == 1.2.3 ]]
[[ $gvm_go_name == go1.23.12 && -z ${RUSTUP_TOOLCHAIN:-} ]]
[[ $(<"$BUNVM_DIR/etc/current") == original-default ]]
print 'Runtime version switching passed'
